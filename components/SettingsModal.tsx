
import React, { useState, useEffect } from 'react';
import { X, Key, Sliders, Volume2, Save, Info, Loader2, Sparkles } from 'lucide-react';
import { AppSettings, Voice } from '../types';
import { fetchVoices } from '../services/tts';

interface SettingsModalProps {
  settings: AppSettings;
  onSave: (settings: AppSettings) => void;
  onClose: () => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onSave, onClose }) => {
  const [localSettings, setLocalSettings] = useState<AppSettings>({ ...settings });
  const [voices, setVoices] = useState<Voice[]>([]);
  const [isLoadingVoices, setIsLoadingVoices] = useState(false);

  useEffect(() => {
    const loadVoices = async () => {
      setIsLoadingVoices(true);
      try {
        const list = await fetchVoices(localSettings.elevenLabsApiKey);
        setVoices(list);
      } catch (err) {
        console.error("Failed to fetch voices in modal", err);
      } finally {
        setIsLoadingVoices(false);
      }
    };
    loadVoices();
  }, [localSettings.elevenLabsApiKey]);

  const handleSave = () => {
    onSave(localSettings);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-white/20">
        <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-lg shadow-indigo-100">
              <Sliders size={20} strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="font-extrabold text-gray-900 text-lg tracking-tight">Audio Experience</h3>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">Global Configuration</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-all active:scale-90">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 space-y-8 overflow-y-auto max-h-[70vh]">
          {/* ElevenLabs API Key */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-xs font-black text-gray-400 uppercase tracking-widest">
              <Key size={14} className="text-indigo-500" />
              ElevenLabs Engine Key
            </label>
            <div className="relative group">
              <input 
                type="password"
                value={localSettings.elevenLabsApiKey}
                onChange={(e) => setLocalSettings({ ...localSettings, elevenLabsApiKey: e.target.value })}
                placeholder="Enter your xi-api-key"
                className="w-full px-5 py-4 bg-gray-50 border-2 border-transparent rounded-2xl text-sm focus:border-indigo-500 focus:bg-white focus:outline-none transition-all group-hover:bg-gray-100/50"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20">
                <Sparkles size={16} />
              </div>
            </div>
            <p className="text-[10px] text-gray-400 font-medium flex items-center gap-1.5 px-1">
              <Info size={12} className="text-indigo-300" />
              Settings are saved in your local storage for persistence.
            </p>
          </div>

          {/* Voice Selector - MOVED HERE */}
          <div className="space-y-3">
            <label className="flex items-center gap-2 text-xs font-black text-gray-400 uppercase tracking-widest">
              <Volume2 size={14} className="text-indigo-500" />
              Active Narrative Voice
            </label>
            <div className="relative">
              <select 
                value={localSettings.defaultVoiceId}
                onChange={(e) => setLocalSettings({ ...localSettings, defaultVoiceId: e.target.value })}
                className="w-full px-5 py-4 bg-indigo-50/50 border-2 border-indigo-100/50 rounded-2xl text-sm font-bold text-indigo-900 appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all cursor-pointer"
              >
                {voices.map(v => (
                  <option key={v.voice_id} value={v.voice_id}>
                    {v.name} ({v.category})
                  </option>
                ))}
                {voices.length === 0 && <option value={localSettings.defaultVoiceId}>Default Voice</option>}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-indigo-400">
                {isLoadingVoices ? <Loader2 size={18} className="animate-spin" /> : <Volume2 size={18} />}
              </div>
            </div>
          </div>

          {/* Voice Tuning Settings */}
          <div className="space-y-6 pt-2 border-t border-gray-100">
            <label className="flex items-center gap-2 text-xs font-black text-gray-400 uppercase tracking-widest">
              <Sliders size={14} className="text-indigo-500" />
              Voice Tuning
            </label>
            
            <div className="grid grid-cols-1 gap-6">
              <div className="space-y-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Stability</span>
                  <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">{(localSettings.stability * 100).toFixed(0)}%</span>
                </div>
                <input 
                  type="range" min="0" max="1" step="0.01"
                  value={localSettings.stability}
                  onChange={(e) => setLocalSettings({ ...localSettings, stability: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              <div className="space-y-3 p-4 bg-gray-50 rounded-2xl border border-gray-100">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-black text-gray-500 uppercase tracking-wider">Similarity Boost</span>
                  <span className="text-xs font-black text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-lg">{(localSettings.similarity * 100).toFixed(0)}%</span>
                </div>
                <input 
                  type="range" min="0" max="1" step="0.01"
                  value={localSettings.similarity}
                  onChange={(e) => setLocalSettings({ ...localSettings, similarity: parseFloat(e.target.value) })}
                  className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="px-8 py-6 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          <button 
            onClick={onClose}
            className="text-xs font-black text-gray-400 hover:text-gray-600 uppercase tracking-widest transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="flex items-center gap-2 px-8 py-3.5 bg-indigo-600 text-white text-sm font-black rounded-2xl hover:bg-indigo-700 shadow-xl shadow-indigo-100 transition-all active:scale-95 uppercase tracking-widest"
          >
            <Save size={18} />
            Apply Settings
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
