import React, { useState, useEffect } from 'react';
import { 
  Signal, 
  Wifi, 
  Battery, 
  UserCircle2, 
  Settings2,
  Mail,
  MessageSquare,
  FileSpreadsheet,
  Presentation,
  Sparkles,
  ChevronRight,
  Clock,
  Calendar,
  LayoutDashboard,
  History,
  Search,
  Mic
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { BeatriceLive } from './components/BeatriceLive';

export default function App() {
  const [isLiveMode, setIsLiveMode] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'skills'>('dashboard');

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('nl-BE', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  const skills = [
    { 
      group: "Email", 
      icon: Mail, 
      color: "text-blue-400",
      actions: ["Verzenden", "Lezen", "Beantwoorden", "Doorsturen", "Concept maken", "Bewerken", "Zoeken", "Archiveren", "Verwijderen", "Labelen", "Markeren als gelezen"] 
    },
    { 
      group: "WhatsApp", 
      icon: MessageSquare, 
      color: "text-green-400",
      actions: ["Bericht sturen", "Concept maken", "Beantwoorden", "Media versturen", "Zoeken in chats", "Berichten lezen"] 
    },
    { 
      group: "CSV", 
      icon: FileSpreadsheet, 
      color: "text-emerald-400",
      actions: ["Maken", "Lezen", "Bewerken", "Rijen toevoegen", "Rijen bijwerken", "Rijen verwijderen", "Kolommen hernoemen", "Filteren", "Sorteren", "Exporteren"] 
    },
    { 
      group: "PowerPoint", 
      icon: Presentation, 
      color: "text-orange-400",
      actions: ["Maken", "Bewerken", "Dia's toevoegen", "Inhoud bijwerken", "Afbeeldingen invoegen", "Grafieken invoegen", "Sjabloon toepassen", "Exporteren"] 
    },
    { 
      group: "Extra Acties", 
      icon: Sparkles, 
      color: "text-purple-400",
      actions: ["Emails samenvatten", "WhatsApp chats samenvatten", "CSV naar PPT converteren", "Email naar PPT converteren", "Rapport genereren van CSV"] 
    }
  ];

  return (
    <div className="min-h-screen bg-[#f9f9f9] text-[#5d6d31] font-sans selection:bg-[#b8c69f]/30">
      {/* Status Bar */}
      <div className="fixed top-0 left-0 right-0 h-10 px-6 flex items-center justify-between z-40 bg-[#1a1a1a] text-white">
        <div className="flex items-center gap-4">
          <span className="text-xs font-bold tracking-tighter">{formatTime(currentTime)}</span>
          <div className="flex items-center gap-1.5 opacity-60">
            <Signal className="w-3 h-3" />
            <Wifi className="w-3 h-3" />
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5 opacity-60">
            <span className="text-[10px] font-bold">98%</span>
            <Battery className="w-4 h-4 rotate-90" />
          </div>
        </div>
      </div>

      <main className="pt-16 pb-32 px-6 max-w-2xl mx-auto">
        {/* Header */}
        <header className="mb-12">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-6"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#b8c69f] to-[#a4b486] flex items-center justify-center shadow-sm">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" className="text-white">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2V7h2v10z" opacity="0.2"/>
                  <path d="M13 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9zm-1 14h-2v-6h2v6zm4 0h-2V7h2v10z"/>
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Beatrice</h1>
                <p className="text-[#c1c6b5] text-xs font-bold uppercase tracking-widest">Eburon AI</p>
              </div>
            </div>
            <button className="p-3 rounded-2xl bg-[#f2f4e8] border border-[#5d6d31]/5 hover:bg-[#e8ead8] transition-colors">
              <Settings2 className="w-5 h-5 opacity-60" />
            </button>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mb-8"
          >
            <h2 className="text-4xl font-serif italic mb-1">Goedenavond, Bos Jo</h2>
            <p className="text-[#5d6d31]/40 text-sm font-medium uppercase tracking-widest">{formatDate(currentTime)}</p>
          </motion.div>

          {/* Quick Stats / Status */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-5 rounded-3xl bg-[#f2f4e8] border border-[#5d6d31]/5 flex flex-col gap-2 shadow-sm">
              <div className="flex items-center gap-2 text-[#a4b486]">
                <Clock className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-widest">Volgende afspraak</span>
              </div>
              <p className="text-sm font-bold">Meeting met Johan</p>
              <p className="text-xs opacity-60">Over 45 minuten</p>
            </div>
            <div className="p-5 rounded-3xl bg-[#f2f4e8] border border-[#5d6d31]/5 flex flex-col gap-2 shadow-sm">
              <div className="flex items-center gap-2 text-blue-500">
                <Mail className="w-4 h-4" />
                <span className="text-[10px] font-bold uppercase tracking-widest">Ongelezen mails</span>
              </div>
              <p className="text-sm font-bold">12 nieuwe berichten</p>
              <p className="text-xs opacity-60">3 urgent</p>
            </div>
          </div>
        </header>

        {/* Content Tabs */}
        <div className="flex items-center gap-2 mb-8 p-1.5 bg-[#f2f4e8] rounded-2xl border border-[#5d6d31]/5 w-fit shadow-sm">
          {[
            { id: 'dashboard', icon: LayoutDashboard, label: 'Overzicht' },
            { id: 'skills', icon: Sparkles, label: 'Vaardigheden' },
            { id: 'history', icon: History, label: 'Historiek' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === tab.id ? 'bg-[#5d6d31] text-white shadow-md' : 'text-[#5d6d31]/40 hover:text-[#5d6d31]/60'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.section
              key="dashboard"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-serif italic">Recente Acties</h3>
                <button className="text-xs font-bold text-[#a4b486] uppercase tracking-widest flex items-center gap-1">
                  Alles zien <ChevronRight className="w-3 h-3" />
                </button>
              </div>

              <div className="space-y-3">
                {[
                  { title: "Email concept gemaakt", time: "10 min geleden", type: "email" },
                  { title: "WhatsApp bericht verstuurd", time: "25 min geleden", type: "whatsapp" },
                  { title: "CSV rapport geëxporteerd", time: "1 uur geleden", type: "csv" }
                ].map((item, i) => (
                  <div key={i} className="group p-5 rounded-3xl bg-[#f2f4e8] border border-[#5d6d31]/5 flex items-center justify-between hover:bg-[#e8ead8] transition-all cursor-pointer shadow-sm">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-white/50 flex items-center justify-center shadow-inner">
                        {item.type === 'email' && <Mail className="w-5 h-5 text-blue-500" />}
                        {item.type === 'whatsapp' && <MessageSquare className="w-5 h-5 text-green-500" />}
                        {item.type === 'csv' && <FileSpreadsheet className="w-5 h-5 text-emerald-500" />}
                      </div>
                      <div>
                        <p className="text-sm font-bold">{item.title}</p>
                        <p className="text-[10px] text-[#5d6d31]/40 uppercase tracking-widest font-bold">{item.time}</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 opacity-20 group-hover:opacity-100 transition-opacity" />
                  </div>
                ))}
              </div>
            </motion.section>
          )}

          {activeTab === 'skills' && (
            <motion.section
              key="skills"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-8"
            >
              {skills.map((skill, i) => (
                <div key={i} className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl bg-[#f2f4e8] border border-[#5d6d31]/5 shadow-sm ${skill.color}`}>
                      <skill.icon className="w-5 h-5" />
                    </div>
                    <h4 className="text-xl font-serif italic">{skill.group}</h4>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {skill.actions.map((action, j) => (
                      <span 
                        key={j} 
                        className="px-4 py-2 rounded-full bg-[#f2f4e8] border border-[#5d6d31]/5 text-[10px] font-bold uppercase tracking-widest text-[#5d6d31]/60 hover:text-[#5d6d31] hover:border-[#5d6d31]/20 transition-all cursor-default shadow-sm"
                      >
                        {action}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* Beatrice Floating Action Button */}
      <div className="fixed bottom-10 left-0 right-0 flex justify-center z-40">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setIsLiveMode(true)}
          className="relative group"
        >
          <div className="absolute -inset-6 bg-[#b8c69f] rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity" />
          <div className="relative flex items-center gap-4 px-10 py-6 bg-gradient-to-b from-[#b8c69f] to-[#a4b486] rounded-full shadow-xl">
            <div className="relative">
              <Mic className="w-7 h-7 text-white" />
              <motion.div 
                animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute inset-0 bg-white rounded-full -z-10"
              />
            </div>
            <span className="text-base font-bold text-white uppercase tracking-widest">Bel Beatrice</span>
          </div>
        </motion.button>
      </div>

      {/* Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 h-24 px-12 flex items-center justify-between z-30 bg-white/80 backdrop-blur-xl border-t border-[#5d6d31]/5 shadow-[0_-4px_20px_rgba(0,0,0,0.03)]">
        <button className="p-2 text-[#5d6d31] opacity-40 hover:opacity-100 transition-opacity"><LayoutDashboard className="w-7 h-7" /></button>
        <button className="p-2 text-[#5d6d31] opacity-40 hover:opacity-100 transition-opacity"><Search className="w-7 h-7" /></button>
        <div className="w-16" /> {/* Spacer for FAB */}
        <button className="p-2 text-[#5d6d31] opacity-40 hover:opacity-100 transition-opacity"><Calendar className="w-7 h-7" /></button>
        <button className="p-2 text-[#5d6d31] opacity-40 hover:opacity-100 transition-opacity"><UserCircle2 className="w-7 h-7" /></button>
      </div>

      {/* Live Mode Overlay */}
      <AnimatePresence>
        {isLiveMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50"
          >
            <BeatriceLive onClose={() => setIsLiveMode(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
