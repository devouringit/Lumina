
import React, { useState, useRef, useEffect } from 'react';
import { X, Send, BrainCircuit, Sparkles, Library, Trash2, BookOpen } from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { FileMetadata, Folder } from '../types';

interface GlobalChatProps {
  files: FileMetadata[];
  folders: Folder[];
  workspaceName: string;
  onClose: () => void;
}

interface ChatMessage {
  role: 'user' | 'ai';
  text: string;
}

const GlobalChat: React.FC<GlobalChatProps> = ({ files, folders, workspaceName, onClose }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const libraryContext = folders.map(folder => {
        const folderFiles = files.filter(f => f.folderId === folder.id);
        return `Collection [${folder.name}]: ${folderFiles.map(f => `${f.name} (Briefing: ${f.briefing || 'No briefing'})`).join('; ')}`;
      }).join('\n');
      
      const rootFiles = files.filter(f => !f.folderId);
      const rootContext = `Library Root: ${rootFiles.map(f => `${f.name} (Briefing: ${f.briefing || 'No briefing'})`).join('; ')}`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { text: `You are the Lumina Intel for Workspace: "${workspaceName}". 
              Access metadata and briefings for current Workspace files only.
              Library Metadata for "${workspaceName}":
              ${libraryContext}
              ${rootContext}
              Answer concisely. Be specific to this workspace.` },
            ...messages.map(m => ({ text: `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}` })),
            { text: `User: ${userMsg}` }
          ]
        }
      });

      setMessages(prev => [...prev, { role: 'ai', text: response.text || "No response generated." }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', text: "Workspace Intel error. Verify your connection." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 w-full md:w-[450px] bg-white shadow-2xl z-[60] flex flex-col animate-in slide-in-from-right duration-300 border-l border-gray-100">
      <div className="px-6 py-5 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-purple-50 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-600 text-white rounded-xl shadow-lg">
            <BrainCircuit size={20} />
          </div>
          <div>
            <h3 className="font-black text-gray-900 tracking-tight leading-none truncate max-w-[200px]">{workspaceName} Intel</h3>
            <p className="text-[9px] text-purple-600 font-black uppercase tracking-widest mt-1">Scoped Knowledge</p>
          </div>
        </div>
        <button onClick={onClose} className="p-2 text-gray-400 hover:bg-white rounded-xl transition-all"><X size={24} /></button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-indigo-50 text-indigo-400 rounded-3xl flex items-center justify-center mb-6">
              <Library size={32} />
            </div>
            <h4 className="text-lg font-black text-gray-900">Query this Workspace</h4>
            <p className="text-sm text-gray-400 mt-2 font-medium">I understand everything inside "{workspaceName}".</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`max-w-[85%] px-5 py-3.5 rounded-2xl text-[13px] font-medium ${msg.role === 'user' ? 'bg-indigo-600 text-white' : 'bg-gray-50 border border-gray-100 text-gray-800'}`}>
              {msg.text}
            </div>
          </div>
        ))}
        {isLoading && <div className="text-[10px] font-black text-purple-400 animate-pulse px-2 uppercase">Scanning Workspace...</div>}
        <div ref={scrollRef} />
      </div>

      <div className="p-6 bg-white border-t border-gray-100">
        <form onSubmit={handleSubmit} className="relative">
          <input 
            value={input} onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask about ${workspaceName}...`}
            className="w-full pl-6 pr-14 py-4 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-purple-500/20 outline-none"
          />
          <button type="submit" disabled={!input.trim() || isLoading} className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-purple-600 text-white rounded-xl disabled:opacity-30">
            <Send size={18} />
          </button>
        </form>
        <div className="mt-4 flex items-center justify-between text-[10px] font-black text-gray-300 uppercase tracking-widest">
          <button onClick={() => setMessages([])} className="flex items-center gap-1.5 hover:text-red-400"><Trash2 size={12} /> Reset Chat</button>
          <div className="flex items-center gap-1.5"><BookOpen size={12} /> {files.length} Entries</div>
        </div>
      </div>
    </div>
  );
};

export default GlobalChat;
