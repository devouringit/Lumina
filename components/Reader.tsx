
import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import { 
  Play, Pause, SkipBack, SkipForward, Loader2, Volume2, AlertCircle, 
  NotebookPen, Edit2, X, Save, RotateCcw, RotateCw, 
  Sparkles, MessageSquare, Send, Trash2, Clock, FastForward
} from 'lucide-react';
import { FileMetadata, ReaderStatus, AppSettings } from '../types';
import { generateSpeech } from '../services/tts';
import { getCachedAudio, cacheAudio, saveFile } from '../services/firebase';
import { GoogleGenAI } from "@google/genai";

interface ReaderProps {
  file: FileMetadata;
  settings: AppSettings;
  onNextFile: () => void;
  onPrevFile: () => void;
  onUpdateFile: (updated: FileMetadata) => void;
  autoStart?: boolean;
  nonce?: number;
}

interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
}

const Reader: React.FC<ReaderProps> = ({ file, settings, onNextFile, onPrevFile, onUpdateFile, autoStart, nonce }) => {
  const [content, setContent] = useState<string>(file.content);
  const [notes, setNotes] = useState<string>(file.notes || '');
  const [briefing, setBriefing] = useState<string | null>(file.briefing || null);
  const [status, setStatus] = useState<ReaderStatus>(ReaderStatus.IDLE);
  const [currentChunkIndex, setCurrentChunkIndex] = useState(file.lastChunkIndex || 0);
  const [chunks, setChunks] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isBriefingLoading, setIsBriefingLoading] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [isAiThinking, setIsAiThinking] = useState(false);
  const [isNotesModalOpen, setIsNotesModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showResumeToast, setShowResumeToast] = useState(false);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastAudioUrl = useRef<string | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const activeParagraphRef = useRef<HTMLParagraphElement | null>(null);

  // Sync Media Session for native lock screen controls
  const updateMediaSession = useCallback(() => {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: file.name.replace(/\.[^/.]+$/, ""),
        artist: 'Lumina Neural Reader',
        album: `Section ${currentChunkIndex + 1} of ${chunks.length}`,
        artwork: [
          { src: 'https://cdn-icons-png.flaticon.com/512/3616/3616230.png', sizes: '512x512', type: 'image/png' }
        ]
      });
    }
  }, [file.name, currentChunkIndex, chunks.length]);

  const scrollToActive = useCallback(() => {
    if (activeParagraphRef.current && (status === ReaderStatus.READING || status === ReaderStatus.FETCHING)) {
      activeParagraphRef.current.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'center' 
      });
    }
  }, [status]);

  useEffect(() => {
    if (document.visibilityState === 'visible') {
      scrollToActive();
    }
  }, [currentChunkIndex, scrollToActive]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setTimeout(scrollToActive, 100);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [scrollToActive]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isAiThinking]);

  const syncProgress = useCallback(async (index: number) => {
    try {
      const updated = await saveFile({ id: file.id, lastChunkIndex: index });
      onUpdateFile(updated);
    } catch (e) {
      console.error("Progress sync failed", e);
    }
  }, [file.id, onUpdateFile]);

  const playChunk = async (index: number) => {
    if (!chunks[index] || !settings.defaultVoiceId || !audioRef.current) return;
    setStatus(ReaderStatus.FETCHING);
    setError(null);
    updateMediaSession();

    try {
      const cachedBlob = await getCachedAudio(file.id, settings.defaultVoiceId, index);
      let audioBlob: Blob;
      if (cachedBlob) {
        audioBlob = cachedBlob;
      } else {
        if (!settings.elevenLabsApiKey) throw new Error("ElevenLabs API Key required.");
        audioBlob = await generateSpeech(chunks[index], settings.defaultVoiceId, settings);
        await cacheAudio(file.id, settings.defaultVoiceId, index, audioBlob);
      }
      if (lastAudioUrl.current) URL.revokeObjectURL(lastAudioUrl.current);
      const url = URL.createObjectURL(audioBlob);
      lastAudioUrl.current = url;
      audioRef.current.src = url;
      await audioRef.current.play();
      setStatus(ReaderStatus.READING);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
    } catch (err: any) {
      setError(err.message || "Narrative failed.");
      setStatus(ReaderStatus.ERROR);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none';
    }
  };

  const handleTogglePlay = useCallback(() => {
    if (status === ReaderStatus.READING) {
      audioRef.current?.pause();
      setStatus(ReaderStatus.PAUSED);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused';
    } else if (status === ReaderStatus.PAUSED) {
      audioRef.current?.play();
      setStatus(ReaderStatus.READING);
      if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing';
    } else playChunk(currentChunkIndex);
  }, [status, currentChunkIndex, chunks, settings]);

  useEffect(() => {
    audioRef.current = new Audio();
    const a = audioRef.current;

    const handleEnded = () => {
      setCurrentChunkIndex(prev => {
        const next = prev + 1;
        if (next < chunks.length) {
          syncProgress(next);
          playChunk(next);
          return next;
        } else {
          setStatus(ReaderStatus.IDLE);
          if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'none';
          if (autoStart) {
            // Wait brief moment then skip to next file in library
            setTimeout(onNextFile, 1500);
          }
          return prev;
        }
      });
    };

    a.addEventListener('ended', handleEnded);

    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', handleTogglePlay);
      navigator.mediaSession.setActionHandler('pause', handleTogglePlay);
      navigator.mediaSession.setActionHandler('previoustrack', onPrevFile);
      navigator.mediaSession.setActionHandler('nexttrack', onNextFile);
      navigator.mediaSession.setActionHandler('seekbackward', () => {
        if (a) a.currentTime = Math.max(0, a.currentTime - 10);
      });
      navigator.mediaSession.setActionHandler('seekforward', () => {
        if (a) a.currentTime = Math.min(a.duration, a.currentTime + 10);
      });
    }

    return () => {
      a.removeEventListener('ended', handleEnded);
      a.pause();
      if (lastAudioUrl.current) URL.revokeObjectURL(lastAudioUrl.current);
    };
  }, [chunks, onNextFile, onPrevFile, syncProgress, autoStart, handleTogglePlay]);

  useEffect(() => {
    setContent(file.content);
    setNotes(file.notes || '');
    setBriefing(file.briefing || null);
    setIsEditMode(false); 
    setChatHistory([]);
    
    const text = file.content;
    const rawChunks = text.split(/\n\n+/).filter(c => c.trim().length > 0);
    const processedChunks: string[] = [];
    let current = "";
    for (const part of rawChunks) {
      if ((current + part).length > 2000) {
        if (current) processedChunks.push(current.trim());
        current = part;
      } else {
        current += (current ? "\n\n" : "") + part;
      }
    }
    if (current) processedChunks.push(current.trim());
    setChunks(processedChunks);
    
    const startIndex = file.lastChunkIndex || 0;
    setCurrentChunkIndex(startIndex);
    if (startIndex > 0 && !autoStart) {
      setShowResumeToast(true);
      setTimeout(() => setShowResumeToast(false), 3000);
    }
    
    setStatus(ReaderStatus.IDLE);
    if (containerRef.current) containerRef.current.scrollTop = 0;

    if (autoStart && processedChunks.length > 0) {
      setTimeout(() => playChunk(0), 1000);
    }
  }, [file.id, nonce]);

  const generateBriefing = async () => {
    if (isBriefingLoading) return;
    setIsBriefingLoading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [{ text: `Summarize this text for a background listener: ${content}` }]
        }
      });
      const summary = response.text || "Summary unavailable.";
      setBriefing(summary);
      const updated = await saveFile({ id: file.id, briefing: summary });
      onUpdateFile(updated);
    } catch (err) {
      console.error("Briefing failed", err);
    } finally {
      setIsBriefingLoading(false);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isAiThinking) return;

    const userMsg = chatInput.trim();
    setChatInput('');
    setChatHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsAiThinking(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: {
          parts: [
            { text: `Document Context: ${content}` },
            ...chatHistory.map(m => ({ text: `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}` })),
            { text: `User: ${userMsg}` }
          ]
        }
      });
      setChatHistory(prev => [...prev, { role: 'ai', text: response.text || "No response." }]);
    } catch (err) {
      setChatHistory(prev => [...prev, { role: 'ai', text: "Service error." }]);
    } finally {
      setIsAiThinking(false);
    }
  };

  const handleSeek = (seconds: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = Math.max(0, Math.min(audioRef.current.currentTime + seconds, audioRef.current.duration));
    }
  };

  return (
    <div className="flex flex-col h-full bg-white relative">
      {showResumeToast && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-[60] bg-indigo-600 text-white px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] shadow-2xl animate-in fade-in slide-in-from-top-4 flex items-center gap-2 border border-white/20">
          <Clock size={12} />
          Resumed progress
        </div>
      )}

      {/* Control Navigation */}
      <div className="sticky top-0 z-30 bg-white/95 backdrop-blur-xl border-b border-gray-100 px-4 py-3 flex items-center justify-between gap-2 shadow-sm">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsEditMode(!isEditMode)}
            className={`p-2.5 rounded-xl transition-all active:scale-90 ${isEditMode ? 'text-white bg-indigo-600 shadow-lg' : 'text-gray-400 bg-gray-50'}`}
          >
            <Edit2 size={18} />
          </button>
          <div className="h-6 w-px bg-gray-100 mx-1"></div>
          <button 
            onClick={() => setIsChatOpen(!isChatOpen)}
            className={`p-2.5 rounded-xl transition-all active:scale-90 ${isChatOpen ? 'text-white bg-purple-600 shadow-lg' : 'text-purple-600 bg-purple-50'}`}
          >
            <MessageSquare size={18} />
          </button>
        </div>
        
        <div className="flex items-center gap-2">
           <button 
            onClick={generateBriefing}
            disabled={isBriefingLoading}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all active:scale-90 font-black text-[10px] uppercase tracking-widest ${briefing ? 'bg-amber-50 text-amber-600' : 'bg-indigo-600 text-white shadow-lg shadow-indigo-100'}`}
          >
            {isBriefingLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {briefing ? 'Briefing Ready' : 'AI Briefing'}
          </button>
          <button 
            onClick={() => setIsNotesModalOpen(true)}
            className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600 relative active:scale-90 transition-all"
          >
            <NotebookPen size={18} />
            {notes && <span className="absolute top-1 right-1 w-2 h-2 bg-amber-400 rounded-full border-2 border-white"></span>}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden relative">
        <div ref={containerRef} className="flex-1 overflow-y-auto px-6 py-10 md:px-16 md:py-20 no-scrollbar scroll-smooth">
          <div className="max-w-3xl mx-auto pb-64">
            <header className="mb-10">
              <h2 className="text-4xl font-black text-gray-900 tracking-tight leading-tight mb-4">{file.name.replace(/\.[^/.]+$/, "")}</h2>
              <div className="flex items-center gap-3">
                <span className="bg-indigo-600 text-white text-[9px] font-black px-2.5 py-1 rounded-lg uppercase tracking-widest shadow-lg">BACKGROUND SYNC</span>
                <span className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">PART {currentChunkIndex + 1} OF {chunks.length}</span>
              </div>
            </header>

            {briefing && (
              <div className="mb-12 bg-gradient-to-br from-indigo-50/50 to-purple-50/50 border border-indigo-100/30 rounded-4xl p-8 shadow-sm italic text-indigo-900/70 text-sm animate-in fade-in duration-500">
                <ReactMarkdown>{briefing}</ReactMarkdown>
              </div>
            )}

            {isEditMode ? (
              <textarea
                value={content}
                onChange={async (e) => {
                  const val = e.target.value;
                  setContent(val);
                  if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
                  saveTimeoutRef.current = setTimeout(async () => {
                    const updated = await saveFile({ id: file.id, content: val });
                    onUpdateFile(updated);
                  }, 1500);
                }}
                className="w-full min-h-[500px] p-8 bg-gray-50 border-none rounded-4xl font-mono text-base leading-relaxed text-gray-700 focus:ring-0 transition-all resize-none shadow-inner"
              />
            ) : (
              <article className="prose prose-indigo prose-lg max-w-none text-gray-800 selection:bg-indigo-100">
                <ReactMarkdown components={{ 
                  p: ({node, ...props}) => { 
                    const text = String(props.children); 
                    const isCurrent = chunks[currentChunkIndex]?.includes(text.substring(0, 30)); 
                    return (
                      <p 
                        ref={isCurrent ? activeParagraphRef : null}
                        {...props} 
                        className={`transition-all duration-700 rounded-2xl px-4 -mx-4 py-2 mb-6 leading-relaxed ${isCurrent && (status === ReaderStatus.READING || status === ReaderStatus.FETCHING) ? 'bg-indigo-50/80 ring-1 ring-indigo-100/50 text-indigo-900 shadow-sm scale-[1.01] origin-left' : 'opacity-90'}`} 
                      />
                    ); 
                  } 
                }}>
                  {content}
                </ReactMarkdown>
              </article>
            )}

            {error && (
              <div className="mt-12 bg-red-50 border border-red-100 p-6 rounded-3xl flex items-center gap-4 animate-in shake duration-500">
                <AlertCircle className="text-red-500" size={24} />
                <p className="text-sm text-red-700 font-bold">{error}</p>
              </div>
            )}
          </div>
        </div>

        {/* Desktop Sidebar AI */}
        {isChatOpen && (
          <div className="hidden lg:flex w-96 bg-gray-50 border-l border-gray-100 flex-col animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b border-gray-100 bg-white flex items-center justify-between">
              <h3 className="font-black text-gray-900 flex items-center gap-2">
                <MessageSquare size={18} className="text-purple-600" /> Assistant
              </h3>
              <button onClick={() => setChatHistory([])} className="p-2 text-gray-400 hover:text-red-500"><Trash2 size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
              {chatHistory.map((msg, i) => (
                <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[90%] px-5 py-3 rounded-2xl text-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-100 text-gray-800'}`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isAiThinking && <div className="text-[10px] font-black text-purple-400 animate-pulse px-2 uppercase">Thinking...</div>}
              <div ref={chatEndRef} />
            </div>
            <form onSubmit={handleChatSubmit} className="p-6 bg-white border-t border-gray-100">
              <div className="relative">
                <input 
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask a question..."
                  className="w-full pl-6 pr-14 py-4 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-purple-500/20 outline-none"
                />
                <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 bg-purple-600 text-white rounded-xl">
                  <Send size={16} />
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Floating Audio Controller */}
      <div className="fixed bottom-0 left-0 right-0 p-6 z-40 bg-gradient-to-t from-white via-white/80 to-transparent pointer-events-none">
        <div className="max-w-xl mx-auto w-full pointer-events-auto">
          <div className="bg-white/95 backdrop-blur-3xl rounded-5xl shadow-[0_30px_70px_rgba(0,0,0,0.2)] border border-white p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between px-2">
              <div className="flex-1 min-w-0 pr-4">
                <div className="flex items-center gap-2">
                   <p className="text-lg font-black text-gray-900 truncate tracking-tight">{file.name}</p>
                   {autoStart && <FastForward size={14} className="text-indigo-400 animate-pulse" />}
                </div>
                <div className="h-1 w-full bg-gray-100 rounded-full overflow-hidden mt-2">
                  <div 
                    className="h-full bg-indigo-600 transition-all duration-1000" 
                    style={{ width: `${((currentChunkIndex + 1) / chunks.length) * 100}%` }} 
                  />
                </div>
              </div>
              <div className="text-[10px] font-black text-gray-400 bg-gray-50 px-2.5 py-1.5 rounded-xl border border-gray-100 tabular-nums">
                {currentChunkIndex + 1}/{chunks.length}
              </div>
            </div>

            <div className="flex items-center justify-between px-2 pt-1 border-t border-gray-100/50">
              <button onClick={onPrevFile} className="p-3 text-gray-300 hover:text-indigo-600 active:scale-75 transition-all">
                <SkipBack size={24} fill="currentColor" />
              </button>
              
              <div className="flex items-center gap-6 md:gap-8">
                <button onClick={() => handleSeek(-10)} className="p-2 text-gray-400 hover:text-indigo-600 active:scale-90 transition-all flex flex-col items-center">
                  <RotateCcw size={20} /><span className="text-[8px] font-black mt-1">10S</span>
                </button>

                <button 
                  onClick={handleTogglePlay} 
                  className={`w-16 h-16 flex items-center justify-center rounded-[2rem] shadow-2xl transition-all transform active:scale-90 ${status === ReaderStatus.READING || status === ReaderStatus.FETCHING ? 'bg-amber-100 text-amber-600' : 'bg-indigo-600 text-white shadow-indigo-200'}`}
                >
                  {status === ReaderStatus.FETCHING ? <Loader2 size={28} className="animate-spin" /> : status === ReaderStatus.READING ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" className="ml-1" />}
                </button>

                <button onClick={() => handleSeek(10)} className="p-2 text-gray-400 hover:text-indigo-600 active:scale-90 transition-all flex flex-col items-center">
                  <RotateCw size={20} /><span className="text-[8px] font-black mt-1">10S</span>
                </button>
              </div>

              <button onClick={onNextFile} className="p-3 text-gray-300 hover:text-indigo-600 active:scale-75 transition-all">
                <SkipForward size={24} fill="currentColor" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reader;
