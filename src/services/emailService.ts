import { v4 as uuidv4 } from 'uuid';

export interface Email {
  id: string;
  from: string;
  to: string;
  subject: string;
  body: string;
  timestamp: string;
  status: 'read' | 'unread';
  folder: 'inbox' | 'sent' | 'drafts' | 'archived' | 'trash';
  labels: string[];
  replyToId?: string;
}

class EmailService {
  private emails: Email[] = [];

  constructor() {
    // Load from localStorage if available
    const saved = localStorage.getItem('beatrice_emails');
    if (saved) {
      try {
        this.emails = JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved emails", e);
        this.emails = this.getMockEmails();
      }
    } else {
      this.emails = this.getMockEmails();
      this.save();
    }
  }

  private save() {
    localStorage.setItem('beatrice_emails', JSON.stringify(this.emails));
  }

  private getMockEmails(): Email[] {
    return [
      {
        id: '1',
        from: 'johan@example.com',
        to: 'bosjo@eburon.ai',
        subject: 'Project Update: Miles UI',
        body: 'Beste Jo, de nieuwe Miles UI ziet er fantastisch uit. Kunnen we morgen even bellen om de laatste details te bespreken? Groeten, Johan.',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        status: 'unread',
        folder: 'inbox',
        labels: ['project', 'urgent']
      },
      {
        id: '2',
        from: 'marketing@eburon.ai',
        to: 'bosjo@eburon.ai',
        subject: 'Nieuwe campagne strategie',
        body: 'Dag Jo, hierbij de eerste opzet voor de nieuwe campagne. Laat maar weten wat je ervan vindt.',
        timestamp: new Date(Date.now() - 86400000).toISOString(),
        status: 'read',
        folder: 'inbox',
        labels: ['marketing']
      }
    ];
  }

  async list(folder: Email['folder'] = 'inbox'): Promise<Email[]> {
    return this.emails.filter(e => e.folder === folder).sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }

  async search(query: string): Promise<Email[]> {
    const q = query.toLowerCase();
    return this.emails.filter(e => 
      e.subject.toLowerCase().includes(q) || 
      e.body.toLowerCase().includes(q) || 
      e.from.toLowerCase().includes(q) ||
      e.to.toLowerCase().includes(q)
    );
  }

  async get(id: string): Promise<Email | undefined> {
    const email = this.emails.find(e => e.id === id);
    if (email && email.status === 'unread') {
      await this.markAsRead(id);
    }
    return email;
  }

  async send(email: Omit<Email, 'id' | 'timestamp' | 'status' | 'folder' | 'labels'>): Promise<Email> {
    const newEmail: Email = {
      ...email,
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      status: 'read',
      folder: 'sent',
      labels: []
    };
    this.emails.push(newEmail);
    this.save();
    return newEmail;
  }

  async draft(email: Partial<Omit<Email, 'id' | 'timestamp' | 'status' | 'folder'>>): Promise<Email> {
    const newEmail: Email = {
      id: uuidv4(),
      from: 'bosjo@eburon.ai',
      to: '',
      subject: '',
      body: '',
      ...email,
      timestamp: new Date().toISOString(),
      status: 'read',
      folder: 'drafts',
      labels: []
    };
    this.emails.push(newEmail);
    this.save();
    return newEmail;
  }

  async edit(id: string, updates: Partial<Email>): Promise<Email | undefined> {
    const index = this.emails.findIndex(e => e.id === id);
    if (index === -1) return undefined;
    
    this.emails[index] = { ...this.emails[index], ...updates };
    this.save();
    return this.emails[index];
  }

  async reply(originalId: string, body: string): Promise<Email | undefined> {
    const original = this.emails.find(e => e.id === originalId);
    if (!original) return undefined;

    return this.send({
      from: 'bosjo@eburon.ai',
      to: original.from,
      subject: `Re: ${original.subject}`,
      body,
      replyToId: originalId
    });
  }

  async forward(originalId: string, to: string, comment?: string): Promise<Email | undefined> {
    const original = this.emails.find(e => e.id === originalId);
    if (!original) return undefined;

    return this.send({
      from: 'bosjo@eburon.ai',
      to,
      subject: `Fwd: ${original.subject}`,
      body: `${comment ? comment + '\n\n' : ''}---------- Forwarded message ----------\nFrom: ${original.from}\nDate: ${original.timestamp}\nSubject: ${original.subject}\n\n${original.body}`
    });
  }

  async archive(id: string): Promise<boolean> {
    return this.moveToFolder(id, 'archived');
  }

  async delete(id: string): Promise<boolean> {
    const email = this.emails.find(e => e.id === id);
    if (email?.folder === 'trash') {
      this.emails = this.emails.filter(e => e.id !== id);
      this.save();
      return true;
    }
    return this.moveToFolder(id, 'trash');
  }

  async markAsRead(id: string): Promise<boolean> {
    const email = this.emails.find(e => e.id === id);
    if (email) {
      email.status = 'read';
      this.save();
      return true;
    }
    return false;
  }

  async markAsUnread(id: string): Promise<boolean> {
    const email = this.emails.find(e => e.id === id);
    if (email) {
      email.status = 'unread';
      this.save();
      return true;
    }
    return false;
  }

  async addLabel(id: string, label: string): Promise<boolean> {
    const email = this.emails.find(e => e.id === id);
    if (email && !email.labels.includes(label)) {
      email.labels.push(label);
      this.save();
      return true;
    }
    return false;
  }

  private moveToFolder(id: string, folder: Email['folder']): boolean {
    const email = this.emails.find(e => e.id === id);
    if (email) {
      email.folder = folder;
      this.save();
      return true;
    }
    return false;
  }
}

export const emailService = new EmailService();
