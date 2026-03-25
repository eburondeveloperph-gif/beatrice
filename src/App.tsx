import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  Mic, 
  MicOff, 
  PhoneOff, 
  Signal, 
  Wifi, 
  Battery, 
  UserCircle2, 
  Globe, 
  Settings2,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Visualizer } from './components/Visualizer';
import { SubtitleDisplay } from './components/SubtitleDisplay';
import { SubtitleChunk, SUPPORTED_LANGUAGES, Language } from './types';
import { googleTranslateWebProvider } from './services/translationService';

export default function App() {
  const [isListening, setIsListening] = useState(false);
  const [chunks, setChunks] = useState<SubtitleChunk[]>([]);
  const [sourceLang, setSourceLang] = useState<Language>(SUPPORTED_LANGUAGES[0]);
  const [targetLang, setTargetLang] = useState<Language>(SUPPORTED_LANGUAGES[1]);
  const [timer, setTimer] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [volume, setVolume] = useState(0);

  const recognitionRef = useRef<any>(null);
  const isListeningRef = useRef(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const pauseTimerRef = useRef<NodeJS.Timeout | null>(null);
  const translationQueue = useRef<Set<string>>(new Set());
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Timer logic
  useEffect(() => {
    if (isListening) {
      timerRef.current = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isListening]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleTranslation = useCallback(async (chunkId: string, text: string) => {
    if (translationQueue.current.has(chunkId)) return;
    translationQueue.current.add(chunkId);

    try {
      const translated = await googleTranslateWebProvider(text, sourceLang.code, targetLang.code);
      setChunks(prev => prev.map(c => 
        c.id === chunkId ? { ...c, translatedText: translated, status: 'completed' } : c
      ));
    } catch (err) {
      setChunks(prev => prev.map(c => 
        c.id === chunkId ? { ...c, status: 'failed' } : c
      ));
    } finally {
      translationQueue.current.delete(chunkId);
    }
  }, [sourceLang.code, targetLang.code]);

  const startVolumeAnalysis = async () => {
    if (streamRef.current || audioContextRef.current) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      const AudioContextClass = (window as any).AudioContext || (window as any).webkitAudioContext;
      const audioContext = new AudioContextClass();
      audioContextRef.current = audioContext;
      
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      analyserRef.current = analyser;
      
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      
      const updateVolume = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);
        
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        // Normalize volume to 0-1 range, with a bit of sensitivity adjustment
        const normalized = Math.min(1, (average / 128) * 1.5);
        setVolume(normalized);
        
        animationFrameRef.current = requestAnimationFrame(updateVolume);
      };
      
      updateVolume();
    } catch (err) {
      console.error("Error accessing microphone for visualizer:", err);
    }
  };

  const stopVolumeAnalysis = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setVolume(0);
  };

  const startRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setError("Web Speech API is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = sourceLang.code;

    recognition.onstart = () => {
      setIsListening(true);
      isListeningRef.current = true;
      setError(null);
    };

    recognition.onresult = (event: any) => {
      if (pauseTimerRef.current) clearTimeout(pauseTimerRef.current);

      let interimTranscript = '';
      let finalTranscript = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          finalTranscript += event.results[i][0].transcript;
        } else {
          interimTranscript += event.results[i][0].transcript;
        }
      }

      if (finalTranscript) {
        const id = Math.random().toString(36).substr(2, 9);
        const newChunk: SubtitleChunk = {
          id,
          sourceText: finalTranscript.trim(),
          isFinal: true,
          status: 'translating',
          timestamp: Date.now()
        };
        setChunks(prev => [...prev.filter(c => !c.isFinal), newChunk]);
        handleTranslation(id, newChunk.sourceText);
      } else if (interimTranscript) {
        const text = interimTranscript.trim();
        if (!text) return;

        // Update or add interim chunk
        setChunks(prev => {
          const filtered = prev.filter(c => c.isFinal);
          const interimChunk: SubtitleChunk = {
            id: 'interim',
            sourceText: text,
            isFinal: false,
            status: 'pending',
            timestamp: Date.now()
          };
          return [...filtered, interimChunk];
        });

        // Set pause timer to auto-flush
        pauseTimerRef.current = setTimeout(() => {
          setChunks(prev => {
            const interim = prev.find(c => c.id === 'interim');
            if (interim && interim.sourceText) {
              const id = Math.random().toString(36).substr(2, 9);
              const finalized: SubtitleChunk = {
                ...interim,
                id,
                isFinal: true,
                status: 'translating'
              };
              handleTranslation(id, finalized.sourceText);
              return [...prev.filter(c => c.id !== 'interim'), finalized];
            }
            return prev;
          });
        }, 1000);
      }
    };

    recognition.onerror = (event: any) => {
      if (event.error === 'aborted') {
        // "aborted" is often transient or triggered when we stop manually
        return;
      }
      console.error('Speech recognition error:', event.error);
      if (event.error === 'not-allowed') {
        setError("Microphone access denied.");
        setIsListening(false);
        isListeningRef.current = false;
      }
    };

    recognition.onend = () => {
      // Auto-restart if it stopped unexpectedly while we want to be listening
      if (isListeningRef.current) {
        setTimeout(() => {
          if (isListeningRef.current) {
            startRecognition();
          }
        }, 300);
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
    startVolumeAnalysis();
  };

  const stopRecognition = () => {
    isListeningRef.current = false;
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }
    stopVolumeAnalysis();
  };

  const toggleListening = () => {
    if (isListening) {
      stopRecognition();
    } else {
      startRecognition();
    }
  };

  const endCall = () => {
    stopRecognition();
    setChunks([]);
    setTimer(0);
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="flex flex-col h-screen w-full max-w-md bg-[#f9f9f9] text-[#5d6d31] overflow-hidden font-sans shadow-2xl relative">
        {/* Status Bar */}
        <div className="bg-[#1a1a1a] text-white px-6 py-2 flex justify-between items-center text-[11px] font-bold shrink-0 tracking-tight">
          <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
          <div className="flex items-center gap-1.5">
            <Signal className="w-3 h-3" />
            <Wifi className="w-3 h-3" />
            <Battery className="w-4 h-4" />
          </div>
        </div>

        {/* Header */}
        <header className="flex items-center justify-between px-6 py-5 shrink-0">
          <div className="text-[#5d6d31]">
            <Globe className="w-6 h-6" />
          </div>

          <div className="text-center">
            <h1 className="text-xl font-bold tracking-tight text-[#5d6d31] flex items-center gap-2 justify-center">
              Miles <span className="font-mono text-sm bg-[#b8c69f]/20 px-2 py-0.5 rounded-md">{formatTime(timer)}</span>
            </h1>
            <p className="text-[#c1c6b5] text-[10px] font-bold uppercase tracking-[0.2em] mt-0.5">by sesame</p>
          </div>

          <button 
            onClick={() => setShowSettings(!showSettings)}
            className="text-[#5d6d31] hover:opacity-70 transition p-1"
          >
            <Settings2 className="w-6 h-6" />
          </button>
        </header>

        {/* Main Content */}
        <main className="flex-1 flex flex-col items-center justify-between relative px-4 py-4 overflow-hidden">
          <AnimatePresence>
            {showSettings && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="absolute inset-x-0 bottom-0 top-0 z-50 bg-[#f9f9f9] flex flex-col p-8"
              >
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-xl font-bold">Settings</h2>
                  <button onClick={() => setShowSettings(false)} className="text-sm font-bold text-[#c1c6b5]">Close</button>
                </div>
                
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold uppercase text-[#c1c6b5] tracking-widest">Source Language</label>
                    <div className="grid grid-cols-2 gap-2">
                      {SUPPORTED_LANGUAGES.slice(0, 4).map(l => (
                        <button
                          key={l.code}
                          onClick={() => setSourceLang(l)}
                          className={`p-3 text-xs font-bold rounded-xl border transition ${sourceLang.code === l.code ? 'bg-[#5d6d31] text-white border-[#5d6d31]' : 'bg-white border-[#eeeeee]'}`}
                        >
                          {l.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-[10px] font-bold uppercase text-[#c1c6b5] tracking-widest">Target Language</label>
                    <div className="grid grid-cols-2 gap-2">
                      {SUPPORTED_LANGUAGES.slice(0, 4).map(l => (
                        <button
                          key={l.code}
                          onClick={() => setTargetLang(l)}
                          className={`p-3 text-xs font-bold rounded-xl border transition ${targetLang.code === l.code ? 'bg-[#5d6d31] text-white border-[#5d6d31]' : 'bg-white border-[#eeeeee]'}`}
                        >
                          {l.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-auto">
                  <button 
                    onClick={() => setShowSettings(false)}
                    className="w-full py-4 bg-[#5d6d31] text-white rounded-2xl font-bold shadow-lg active:scale-95 transition"
                  >
                    Save Changes
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-4 left-4 right-4 bg-red-50 text-red-600 p-3 rounded-xl flex items-center gap-3 text-xs font-bold shadow-sm z-40 border border-red-100"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </motion.div>
          )}

          <div className="flex-1 flex flex-col items-center justify-center w-full gap-8">
            <div className="scale-90 sm:scale-100">
              <Visualizer isListening={isListening} volume={volume} />
            </div>
            
            <div className="w-full flex justify-center h-[160px] overflow-y-auto no-scrollbar">
              <SubtitleDisplay chunks={chunks} />
            </div>
          </div>
        </main>

        {/* Floating Controls */}
        <div className="px-6 pb-10 pt-4 shrink-0">
          <div className="bg-[#f2f4e8] p-4 rounded-2xl flex justify-between items-center shadow-sm">
            <button 
              onClick={toggleListening}
              className={`flex items-center gap-3 px-4 py-2 rounded-xl transition active:scale-95 ${isListening ? 'bg-[#ff4d6d]/10 text-[#ff4d6d]' : 'text-[#5d6d31]'}`}
            >
              {isListening ? <MicOff className="w-5 h-5 stroke-[2.5px]" /> : <Mic className="w-5 h-5 stroke-[2.5px]" />}
              <span className="text-base font-bold">{isListening ? 'Mute' : 'Listen'}</span>
            </button>

            <button 
              onClick={endCall}
              className="flex items-center gap-3 px-4 py-2 text-gray-800 hover:opacity-70 transition active:scale-95"
            >
              <div className="w-4 h-4 bg-[#ff4d6d] rounded-sm" />
              <span className="text-base font-bold">End call</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
