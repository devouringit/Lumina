
import React from 'react';
import { Volume2, Settings, Sparkles, Menu, LayoutGrid, BrainCircuit } from 'lucide-react';

interface HeaderProps {
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
  onOpenGlobalChat: () => void;
  activeWorkspaceName: string;
}

const Header: React.FC<HeaderProps> = ({ onOpenSettings, onToggleSidebar, onOpenGlobalChat, activeWorkspaceName }) => {
  return (
    <header className="bg-white border-b border-gray-200 px-4 md:px-6 py-3 flex items-center justify-between z-40 shadow-sm">
      <div className="flex items-center gap-3">
        <button 
          onClick={onToggleSidebar}
          className="md:hidden p-2 text-gray-500 hover:bg-gray-100 rounded-xl transition-colors"
        >
          <Menu size={20} />
        </button>
        <div className="flex items-center gap-3 group cursor-pointer">
          <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg transition-transform group-hover:scale-105">
            <Volume2 size={20} strokeWidth={2.5} />
          </div>
          <div className="hidden xs:block">
            <div className="flex items-center gap-2">
              <h1 className="text-base md:text-lg font-bold text-gray-900 tracking-tight leading-none">Lumina</h1>
              <Sparkles size={12} className="text-amber-400" fill="currentColor" />
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <LayoutGrid size={10} className="text-indigo-400" />
              <p className="text-[9px] text-indigo-500 font-black uppercase tracking-widest">{activeWorkspaceName}</p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-2 md:gap-4">
        {/* Workspace Intel Button in Header */}
        <button 
          onClick={onOpenGlobalChat}
          className="flex items-center gap-2 px-3 md:px-5 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-100 transition-all hover:scale-[1.02] active:scale-95 group overflow-hidden"
        >
          <BrainCircuit size={18} className="animate-pulse" />
          <span className="hidden sm:inline text-[10px] font-black uppercase tracking-widest">Workspace Intel</span>
          <div className="sm:hidden w-1.5 h-1.5 bg-amber-400 rounded-full animate-ping" />
        </button>

        <div className="h-6 w-px bg-gray-100 mx-1 hidden sm:block"></div>

        <button 
          onClick={onOpenSettings}
          className="p-2 md:p-2.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all"
        >
          <Settings size={18} />
        </button>
        <div className="hidden md:flex items-center gap-2 pl-1 border-l border-gray-100 ml-1">
          <div className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-gradient-to-tr from-indigo-500 to-violet-500 border-2 border-white shadow-md flex items-center justify-center text-white font-bold text-[10px]">
            GU
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
