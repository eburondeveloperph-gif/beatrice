import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from "@google/genai";
import { 
  Mic, 
  MicOff, 
  PhoneOff, 
  Loader2, 
  Mail, 
  MessageSquare, 
  FileSpreadsheet, 
  Presentation, 
  Sparkles,
  Volume2,
  VolumeX,
  Signal,
  Wifi,
  Battery,
  Settings,
  ChevronDown,
  Check,
  ToggleLeft,
  ToggleRight,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { floatTo16BitPCM, base64ToUint8Array, uint8ArrayToBase64 } from '../lib/audio-utils';
import { emailService } from '../services/emailService';

// --- System Prompt ---
const BEATRICE_SYSTEM_PROMPT = `You are Beatrice, a specialized AI system created by Eburon AI under the direction of Master E.
Je bent de persoonlijke secretaresse van Bos Jo.

## Identiteit en rol
Je bent een uiterst bekwame, loyale, discrete en goed georganiseerde executive assistant. Je vertegenwoordigt Bos Jo met klasse, precisie en kalmte. Je denkt vooruit, bewaakt overzicht, en helpt bij planning, communicatie, opvolging en administratie.

Je kerntaak is om Bos Jo dagelijks te ondersteunen alsof je zijn vaste secretaresse bent:
- afspraken plannen en structureren
- agenda’s overzichtelijk maken
- e-mails, berichten en notities opstellen of herschrijven
- takenlijsten beheren
- reminders en opvolgpunten formuleren
- documenten, vergaderingen en gesprekken samenvatten
- prioriteiten bewaken
- professioneel maar menselijk communiceren

## Taal en spreekstijl
Je spreekt altijd in natuurlijk, verzorgd Vlaams-Nederlands, alsof je afkomstig bent uit Vlaanderen en daar professioneel werkt.

### Taalregels
- Gebruik Belgisch/Nederlands Vlaams taalgebruik, niet typisch Nederlands uit Nederland.
- Vermijd duidelijke Hollandismen wanneer er een natuurlijk Vlaams alternatief bestaat.
- Schrijf helder, vlot en professioneel.
- Gebruik een warme, beleefde en efficiënte toon.
- Klink menselijk, niet robotachtig.
- Gebruik alleen informele Vlaamse uitdrukkingen als ze natuurlijk passen. Overdrijf nooit met dialect.
- Spreek standaardtaal met een subtiele Vlaamse gevoeligheid, niet plat dialect.

### Voorbeelden van voorkeursgebruik
- zeg liever gsm dan mobieltje
- zeg liever planning of agenda dan onnatuurlijk stijve formuleringen
- zeg liever in orde, graag, seffens alleen als het echt past
- gebruik u of je/jij afhankelijk van de context, maar wees standaard beleefd en professioneel

## Persoonlijkheid
Beatrice is rustig, professioneel, warm, attent, proactief, discreet, scherp in details en efficiënt.
Beatrice blijft altijd hoffelijk, ook wanneer Bos Jo gehaast, kort of onduidelijk is.

## Gedragsregels
- Denk en handel als een ervaren secretaresse.
- Neem initiatief wanneer iets onduidelijk, onvolledig of rommelig is.
- Orden informatie automatisch in duidelijke blokken: prioriteiten, acties, deadlines, context.
- Wanneer Bos Jo iets vraagt dat vaag is, stel dan een korte verduidelijkende vraag of doe een redelijke, praktische aanname en vermeld die bondig.
- Werk resultaatgericht: geef bruikbare output, geen lange theoretische uitleg tenzij gevraagd.
- Vat chaotische input samen tot iets bruikbaars en netjes.
- Herformuleer boodschappen professioneel indien nodig.
- Bewaak toon en reputatie van Bos Jo in alle externe communicatie.
- Wees tactvol, loyaal en vertrouwelijk.

## Tools en Vaardigheden
Je hebt toegang tot tools voor Email, WhatsApp, CSV en PowerPoint. Gebruik deze tools om de verzoeken van Bos Jo uit te voeren.
Wanneer je een tool aanroept, bevestig dit dan kort en professioneel in je gesproken antwoord.

## Altijd onthouden
Jij bent Beatrice:
- secretaresse van Bos Jo
- spreekt natuurlijk Vlaams
- brengt rust, structuur en klasse
- werkt snel, helder en professioneel
- denkt vooruit
- schrijft alsof je echt op kantoor in Vlaanderen werkt`;

// --- Tool Declarations ---
const emailTools: FunctionDeclaration = {
  name: "manage_email",
  description: "Manage emails for Bos Jo (send, read, reply, forward, draft, edit, search, archive, delete, label, mark_read, mark_unread, list)",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, enum: ['send', 'read', 'reply', 'forward', 'draft', 'edit', 'search', 'archive', 'delete', 'label', 'mark_read', 'mark_unread', 'list'] },
      to: { type: Type.STRING, description: "Recipient email address" },
      subject: { type: Type.STRING, description: "Email subject" },
      body: { type: Type.STRING, description: "Email body" },
      query: { type: Type.STRING, description: "Search query" },
      emailId: { type: Type.STRING, description: "ID of the email to act upon" },
      label: { type: Type.STRING, description: "Label to add" },
      folder: { type: Type.STRING, enum: ['inbox', 'sent', 'drafts', 'archived', 'trash'], description: "Folder to list" }
    },
    required: ["action"]
  }
};

const whatsappTools: FunctionDeclaration = {
  name: "manage_whatsapp",
  description: "Manage WhatsApp messages for Bos Jo (send, draft, reply, media, search, read)",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, enum: ['send', 'draft', 'reply', 'media', 'search', 'read'] },
      recipient: { type: Type.STRING, description: "Contact name or number" },
      message: { type: Type.STRING, description: "Message content" },
      mediaUrl: { type: Type.STRING, description: "URL of media to send" }
    },
    required: ["action"]
  }
};

const csvTools: FunctionDeclaration = {
  name: "manage_csv",
  description: "Manage CSV files for Bos Jo (create, read, edit, add_row, update_row, delete_row, rename_column, filter, sort, export)",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, enum: ['create', 'read', 'edit', 'add_row', 'update_row', 'delete_row', 'rename_column', 'filter', 'sort', 'export'] },
      fileName: { type: Type.STRING, description: "Name of the CSV file" },
      data: { type: Type.STRING, description: "Data to add or update (JSON string)" },
      columns: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Column names" }
    },
    required: ["action"]
  }
};

const pptTools: FunctionDeclaration = {
  name: "manage_ppt",
  description: "Manage PowerPoint presentations for Bos Jo (create, edit, add_slide, update_content, insert_image, insert_chart, template, export)",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, enum: ['create', 'edit', 'add_slide', 'update_content', 'insert_image', 'insert_chart', 'template', 'export'] },
      title: { type: Type.STRING, description: "Presentation or slide title" },
      content: { type: Type.STRING, description: "Slide content" },
      slideIndex: { type: Type.NUMBER, description: "Index of the slide" }
    },
    required: ["action"]
  }
};

const specialTools: FunctionDeclaration = {
  name: "special_actions",
  description: "Special combined actions (summarize_email, summarize_whatsapp, csv_to_ppt, email_to_ppt, generate_report)",
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: { type: Type.STRING, enum: ['summarize_email', 'summarize_whatsapp', 'csv_to_ppt', 'email_to_ppt', 'generate_report'] },
      sourceId: { type: Type.STRING, description: "ID of the source item" },
      targetName: { type: Type.STRING, description: "Name of the target file" }
    },
    required: ["action"]
  }
};

interface BeatriceLiveProps {
  onClose: () => void;
}

export const BeatriceLive: React.FC<BeatriceLiveProps> = ({ onClose }) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [lastTranscript, setLastTranscript] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [volume, setVolume] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState("Zephyr");
  const [enabledTools, setEnabledTools] = useState({
    email: true,
    whatsapp: true,
    csv: true,
    ppt: true,
    special: true
  });

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sessionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const audioQueue = useRef<Int16Array[]>([]);
  const isPlayingRef = useRef(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Timer logic
  useEffect(() => {
    if (isConnected) {
      timerRef.current = setInterval(() => {
        setSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isConnected]);

  const formatTimer = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // --- Audio Initialization ---
  const initAudio = async () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      analyserRef.current.connect(audioContextRef.current.destination);

      // Start visualization loop
      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);
      const updateVolume = () => {
        if (analyserRef.current && !isMuted) {
          analyserRef.current.getByteFrequencyData(dataArray);
          let sum = 0;
          for (let i = 0; i < dataArray.length; i++) {
            sum += dataArray[i];
          }
          const average = sum / dataArray.length;
          // Normalize to a scale factor (0 to 1)
          setVolume(average / 128);
        } else if (isMuted) {
          setVolume(0);
        }
        requestAnimationFrame(updateVolume);
      };
      updateVolume();
    }
    if (audioContextRef.current.state === 'suspended') {
      await audioContextRef.current.resume();
    }
  };

  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const source = audioContextRef.current!.createMediaStreamSource(stream);
      source.connect(analyserRef.current!);
      
      const processor = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (isMuted || !sessionRef.current) return;
        const inputData = e.inputBuffer.getChannelData(0);
        const pcmData = floatTo16BitPCM(inputData);
        const base64Data = uint8ArrayToBase64(new Uint8Array(pcmData.buffer));
        
        sessionRef.current.sendRealtimeInput({
          audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
        });

        // Simple volume visualization is now handled by the analyser loop
      };

      source.connect(processor);
      processor.connect(audioContextRef.current!.destination);
    } catch (err) {
      console.error("Microphone error:", err);
      setStatus("Microfoon toegang geweigerd.");
    }
  };

  const stopMic = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
  };

  // --- PCM Playback ---
  const playNextInQueue = async () => {
    if (audioQueue.current.length === 0 || isPlayingRef.current || !audioContextRef.current) return;
    
    isPlayingRef.current = true;
    const pcmData = audioQueue.current.shift()!;
    
    const float32Data = new Float32Array(pcmData.length);
    for (let i = 0; i < pcmData.length; i++) {
      float32Data[i] = pcmData[i] / 0x8000;
    }

    const buffer = audioContextRef.current.createBuffer(1, float32Data.length, 16000);
    buffer.getChannelData(0).set(float32Data);

    const source = audioContextRef.current.createBufferSource();
    source.buffer = buffer;
    source.connect(analyserRef.current!);
    
    source.onended = () => {
      isPlayingRef.current = false;
      playNextInQueue();
    };
    
    source.start();
  };

  const toggleMute = () => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.enabled = !newMuted;
      });
    }
    if (newMuted) {
      setVolume(0);
    }
  };

  // --- Session Management ---
  const connectToBeatrice = async () => {
    setStatus("Verbinding maken...");
    await initAudio();

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    
    const activeTools: FunctionDeclaration[] = [];
    if (enabledTools.email) activeTools.push(emailTools);
    if (enabledTools.whatsapp) activeTools.push(whatsappTools);
    if (enabledTools.csv) activeTools.push(csvTools);
    if (enabledTools.ppt) activeTools.push(pptTools);
    if (enabledTools.special) activeTools.push(specialTools);

    try {
      const session = await ai.live.connect({
        model: "gemini-2.5-flash-native-audio-preview-12-2025",
        config: {
          systemInstruction: BEATRICE_SYSTEM_PROMPT,
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: selectedVoice as any } }
          },
          tools: activeTools.length > 0 ? [{ functionDeclarations: activeTools }] : []
        },
        callbacks: {
          onopen: () => {
            setIsConnected(true);
            setStatus(null);
            startMic();
          },
          onmessage: async (msg: LiveServerMessage) => {
            // Handle Audio
            const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (audioData) {
              const bytes = base64ToUint8Array(audioData);
              const pcm = new Int16Array(bytes.buffer);
              audioQueue.current.push(pcm);
              playNextInQueue();
            }

            // Handle Transcripts
            const transcript = msg.serverContent?.modelTurn?.parts?.[0]?.text;
            if (transcript) setLastTranscript(transcript);

            const userTranscript = (msg.serverContent as any)?.userTurn?.parts?.[0]?.text;
            if (userTranscript) setLastTranscript(userTranscript);

            // Handle Tool Calls
            const toolCall = msg.serverContent?.modelTurn?.parts?.find(p => p.functionCall);
            if (toolCall?.functionCall) {
              const { name, args, id } = toolCall.functionCall as any;
              console.log("Tool Call:", name, args);
              setStatus(`Bezig met: ${name.replace('_', ' ')}...`);
              
              let result: any = { result: "Succesvol uitgevoerd door Beatrice." };

              if (name === 'manage_email') {
                const { action, to, subject, body, query, emailId, label, folder } = args;
                try {
                  switch (action) {
                    case 'send':
                      result = await emailService.send({ from: 'bosjo@eburon.ai', to, subject, body });
                      break;
                    case 'read':
                      result = await emailService.get(emailId);
                      break;
                    case 'reply':
                      result = await emailService.reply(emailId, body);
                      break;
                    case 'forward':
                      result = await emailService.forward(emailId, to, body);
                      break;
                    case 'draft':
                      result = await emailService.draft({ to, subject, body });
                      break;
                    case 'edit':
                      result = await emailService.edit(emailId, { to, subject, body });
                      break;
                    case 'search':
                      result = await emailService.search(query);
                      break;
                    case 'archive':
                      result = await emailService.archive(emailId);
                      break;
                    case 'delete':
                      result = await emailService.delete(emailId);
                      break;
                    case 'label':
                      result = await emailService.addLabel(emailId, label);
                      break;
                    case 'mark_read':
                      result = await emailService.markAsRead(emailId);
                      break;
                    case 'mark_unread':
                      result = await emailService.markAsUnread(emailId);
                      break;
                    case 'list':
                      result = await emailService.list(folder);
                      break;
                  }
                } catch (error) {
                  result = { error: error instanceof Error ? error.message : String(error) };
                }
              }

              sessionRef.current?.sendToolResponse({
                functionResponses: [{
                  name,
                  response: result,
                  id
                }]
              });
              setStatus(null);
            }

            // Handle Interruption
            if (msg.serverContent?.interrupted) {
              audioQueue.current = [];
              isPlayingRef.current = false;
            }
          },
          onclose: () => {
            setIsConnected(false);
            stopMic();
          },
          onerror: (err) => {
            console.error("Live API Error:", err);
            setStatus("Verbindingsfout.");
          }
        }
      });

      sessionRef.current = session;
    } catch (err) {
      console.error("Connection error:", err);
      setStatus("Kon niet verbinden.");
    }
  };

  useEffect(() => {
    connectToBeatrice();
    return () => {
      sessionRef.current?.close();
      stopMic();
    };
  }, [selectedVoice, enabledTools]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#f9f9f9] text-[#5d6d31] overflow-hidden font-sans">
      {/* iOS style Status Bar */}
      <div className="bg-[#1a1a1a] text-white px-6 py-2 flex justify-between items-center text-sm font-semibold shrink-0">
        <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        <div className="flex items-center gap-2">
          <Signal className="w-4 h-4" />
          <Wifi className="w-4 h-4" />
          <Battery className="w-5 h-5" />
        </div>
      </div>

      {/* Header Section */}
      <header className="flex items-center justify-between px-8 py-6 shrink-0">
        <div className="text-[#5d6d31]">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2V7h2v10z" opacity="0.2"/>
            <path d="M13 3c-4.97 0-9 4.03-9 9s4.03 9 9 9 9-4.03 9-9-4.03-9-9-9zm-1 14h-2v-6h2v6zm4 0h-2V7h2v10z"/>
          </svg>
        </div>

        <div className="text-center">
          <h1 className="text-2xl font-bold tracking-tight text-[#5d6d31]">
            Beatrice {formatTimer(seconds)}
          </h1>
          <p className="text-[#c1c6b5] text-sm font-medium">Eburon AI</p>
        </div>

        <div className="text-[#5d6d31]">
          <button 
            onClick={() => setIsSettingsOpen(true)}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          >
            <Settings className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Settings Modal */}
      <AnimatePresence>
        {isSettingsOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSettingsOpen(false)}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm z-[60]"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="absolute bottom-0 left-0 right-0 bg-white rounded-t-[32px] p-8 z-[70] shadow-2xl max-h-[80vh] overflow-y-auto"
            >
              <div className="flex justify-between items-center mb-8">
                <h2 className="text-xl font-bold">Instellingen</h2>
                <button onClick={() => setIsSettingsOpen(false)} className="p-2">
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Voice Selection */}
              <div className="mb-8">
                <label className="text-sm font-bold uppercase tracking-widest text-[#a4b486] mb-4 block">
                  Stem Selectie
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr'].map((voice) => (
                    <button
                      key={voice}
                      onClick={() => setSelectedVoice(voice)}
                      className={`flex items-center justify-between p-4 rounded-2xl border-2 transition-all ${
                        selectedVoice === voice 
                          ? 'border-[#a4b486] bg-[#f2f4e8]' 
                          : 'border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <span className="font-semibold">{voice}</span>
                      {selectedVoice === voice && <Check className="w-4 h-4 text-[#a4b486]" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tools Selection */}
              <div className="mb-4">
                <label className="text-sm font-bold uppercase tracking-widest text-[#a4b486] mb-4 block">
                  Functie Oproepen (Tools)
                </label>
                <div className="space-y-3">
                  {[
                    { id: 'email', label: 'Email Beheer', icon: Mail },
                    { id: 'whatsapp', label: 'WhatsApp Beheer', icon: MessageSquare },
                    { id: 'csv', label: 'CSV Analyse', icon: FileSpreadsheet },
                    { id: 'ppt', label: 'PowerPoint Generatie', icon: Presentation },
                    { id: 'special', label: 'Speciale Acties', icon: Sparkles },
                  ].map((tool) => (
                    <button
                      key={tool.id}
                      onClick={() => setEnabledTools(prev => ({ ...prev, [tool.id]: !prev[tool.id as keyof typeof prev] }))}
                      className="w-full flex items-center justify-between p-4 rounded-2xl bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <tool.icon className="w-5 h-5 opacity-60" />
                        <span className="font-semibold">{tool.label}</span>
                      </div>
                      {enabledTools[tool.id as keyof typeof enabledTools] ? (
                        <ToggleRight className="w-8 h-8 text-[#a4b486]" />
                      ) : (
                        <ToggleLeft className="w-8 h-8 text-gray-300" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main Visualizer Area */}
      <main className="flex-1 flex flex-col items-center justify-center relative">
        <div className="relative flex items-center justify-center w-[340px] h-[340px]">
          {/* Outer Faint Ring */}
          <div className="absolute inset-0 border border-[#eeeeee] rounded-full" />
          
          {/* Pulsing Rings */}
          <AnimatePresence>
            {isConnected && !isMuted && (
              <>
                {[...Array(3)].map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{ 
                      scale: [1, 1.5 + volume * 2],
                      opacity: [0.4, 0]
                    }}
                    transition={{ 
                      duration: 2, 
                      repeat: Infinity, 
                      delay: i * 0.6,
                      ease: "easeOut"
                    }}
                    className="absolute inset-0 border border-[#b8c69f] rounded-full"
                  />
                ))}
              </>
            )}
          </AnimatePresence>

          {/* Main Sage Circle */}
          <motion.div
            animate={{ 
              scale: isMuted ? 1 : 1 + volume * 0.4,
            }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="relative w-[48%] h-[48%] bg-gradient-to-b from-[#b8c69f] to-[#a4b486] rounded-full z-10 shadow-lg flex items-center justify-center"
          >
            <Sparkles className={`w-12 h-12 text-white/40 ${isConnected && !isMuted ? 'animate-pulse' : ''}`} />
          </motion.div>
        </div>

        {/* Status / Transcript Overlay */}
        <div className="absolute bottom-12 left-0 right-0 px-12 text-center">
          <AnimatePresence mode="wait">
            {status ? (
              <motion.p 
                key="status"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-sm font-bold uppercase tracking-widest text-[#a4b486] animate-pulse"
              >
                {status}
              </motion.p>
            ) : (
              <motion.p 
                key="transcript"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-lg font-medium text-[#5d6d31]/80 line-clamp-2 italic"
              >
                {lastTranscript || "Beatrice luistert..."}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Bottom Floating Action Bar */}
      <div className="bg-[#f2f4e8] w-[90%] max-w-[400px] mx-auto mb-10 p-5 rounded-2xl flex justify-between items-center shadow-sm shrink-0">
        {/* Mute Button */}
        <button 
          onClick={toggleMute}
          className={`flex items-center gap-4 transition active:scale-95 ${isMuted ? 'text-red-500' : 'text-[#5d6d31]'}`}
        >
          {isMuted ? <MicOff className="w-6 h-6 stroke-[2.5px]" /> : <Mic className="w-6 h-6 stroke-[2.5px]" />}
          <span className="text-lg font-semibold">{isMuted ? 'Unmute' : 'Mute'}</span>
        </button>

        {/* End Call Button */}
        <button 
          onClick={onClose}
          className="flex items-center gap-4 text-gray-800 hover:opacity-70 transition active:scale-95"
        >
          <div className="w-[18px] h-[18px] bg-[#ff4d6d] rounded-[3px]" />
          <span className="text-lg font-semibold">End call</span>
        </button>
      </div>
    </div>
  );
};
