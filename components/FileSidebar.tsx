
import React, { useState, useRef, useEffect } from 'react';
import { 
  FileText, Search, Plus, Trash2, Edit3, Loader2, X, Library, 
  Folder, FolderPlus, ChevronRight, ChevronDown, PlayCircle,
  BrainCircuit, Sparkles, LayoutGrid, Check, AlertTriangle
} from 'lucide-react';
import { FileMetadata, Folder as FolderType, Workspace } from '../types';

interface FileSidebarProps {
  workspaces: Workspace[];
  activeWorkspaceId: string;
  onSelectWorkspace: (id: string) => void;
  onAddWorkspace: (name: string) => void;
  onDeleteWorkspace: (id: string) => void;
  files: FileMetadata[];
  folders: FolderType[];
  selectedFile: FileMetadata | null;
  onSelectFile: (file: FileMetadata) => void;
  onAddFile: (folderId?: string) => void;
  onEditFile: (file: FileMetadata) => void;
  onDeleteFile: (id: string) => void;
  onAddFolder: (name: string) => void;
  onDeleteFolder: (id: string) => void;
  onPlayFolder: (folderId?: string) => void;
  onOpenGlobalChat: () => void;
  isLoading: boolean;
  isOpen: boolean;
  onClose: () => void;
}

const FileSidebar: React.FC<FileSidebarProps> = ({ 
  workspaces, activeWorkspaceId, onSelectWorkspace, onAddWorkspace, onDeleteWorkspace,
  files, folders, selectedFile, onSelectFile, onAddFile, onEditFile, 
  onDeleteFile, onAddFolder, onDeleteFolder, onPlayFolder, onOpenGlobalChat, isLoading, isOpen, onClose 
}) => {
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({ 'root': true });
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  
  const [isAddingWorkspace, setIsAddingWorkspace] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const wsInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isAddingWorkspace && wsInputRef.current) {
      wsInputRef.current.focus();
    }
  }, [isAddingWorkspace]);

  const toggleFolder = (id: string) => {
    setExpandedFolders(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCreateWorkspace = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (newWorkspaceName.trim()) {
      onAddWorkspace(newWorkspaceName.trim());
      setNewWorkspaceName('');
      setIsAddingWorkspace(false);
    }
  };

  const handleWorkspaceRightClick = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    if (workspaces.length <= 1) return;
    if (window.confirm("Delete this entire Workspace and all its contents?")) {
      onDeleteWorkspace(id);
    }
  };

  const FileItem = ({ file, indent = false }: { file: FileMetadata, indent?: boolean }) => (
    <div
      onClick={() => onSelectFile(file)}
      className={`group relative w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all cursor-pointer ${indent ? 'ml-4 w-[calc(100%-1rem)]' : ''} ${
        selectedFile?.id === file.id ? 'bg-indigo-50 shadow-sm ring-1 ring-indigo-100/50' : 'hover:bg-gray-50'
      }`}
    >
      <div className={`p-1.5 rounded-lg shrink-0 ${selectedFile?.id === file.id ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-400'}`}>
        <FileText size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-[12px] font-bold truncate ${selectedFile?.id === file.id ? 'text-indigo-900' : 'text-gray-700'}`}>
          {file.name}
        </p>
      </div>
      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={(e) => { e.stopPropagation(); onEditFile(file); }} className="p-1.5 text-gray-400 hover:text-indigo-600">
          <Edit3 size={14} />
        </button>
        <button onClick={(e) => { e.stopPropagation(); onDeleteFile(file.id); }} className="p-1.5 text-gray-400 hover:text-red-500">
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {isOpen && <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm z-50 md:hidden" onClick={onClose} />}
      
      <aside className={`
        fixed inset-y-0 left-0 w-[90%] sm:w-96 bg-white flex z-50 transform transition-transform duration-300 md:static md:translate-x-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Workspace Command Bar (Slim Left Bar) */}
        <div className="w-16 sm:w-20 bg-gray-900 flex flex-col items-center py-6 gap-5 overflow-y-auto no-scrollbar shrink-0 border-r border-gray-800">
          {workspaces.map(ws => (
            <button
              key={ws.id}
              onClick={() => onSelectWorkspace(ws.id)}
              onContextMenu={(e) => handleWorkspaceRightClick(e, ws.id)}
              className={`w-10 h-10 sm:w-12 sm:h-12 rounded-2xl flex items-center justify-center text-[11px] font-black transition-all transform active:scale-90 relative group ${
                activeWorkspaceId === ws.id 
                  ? 'bg-indigo-600 text-white shadow-[0_0_20px_rgba(79,70,229,0.4)]' 
                  : 'bg-gray-800 text-gray-400 hover:bg-gray-700 hover:text-gray-200'
              }`}
            >
              <span className="truncate px-1">{ws.name.substring(0, 2).toUpperCase()}</span>
              {activeWorkspaceId === ws.id && (
                <div className="absolute -left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-white rounded-r-full animate-in slide-in-from-left duration-300" />
              )}
              {/* Tooltip */}
              <div className="absolute left-full ml-3 px-3 py-1.5 bg-gray-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity font-bold uppercase tracking-widest z-[100] whitespace-nowrap shadow-xl border border-gray-700">
                {ws.name} <span className="ml-2 text-gray-500 text-[8px]">(Right-click to Delete)</span>
              </div>
            </button>
          ))}

          {/* New Workspace Entry Area */}
          <div className="flex flex-col items-center gap-3 w-full px-2">
            {isAddingWorkspace ? (
              <form onSubmit={handleCreateWorkspace} className="flex flex-col items-center gap-2 w-full animate-in zoom-in-95 duration-200">
                <input
                  ref={wsInputRef}
                  value={newWorkspaceName}
                  onChange={(e) => setNewWorkspaceName(e.target.value)}
                  placeholder="NAME"
                  onBlur={() => { if (!newWorkspaceName) setIsAddingWorkspace(false); }}
                  className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-800 border-2 border-indigo-500 rounded-2xl text-[9px] font-black text-center text-white focus:outline-none uppercase tracking-tighter"
                />
                <button type="submit" className="p-1.5 bg-green-500 text-white rounded-full shadow-lg active:scale-90 transition-transform">
                  <Check size={12} strokeWidth={4} />
                </button>
              </form>
            ) : (
              <button 
                onClick={() => setIsAddingWorkspace(true)}
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center border-2 border-dashed border-indigo-600/30 hover:bg-indigo-600 hover:text-white transition-all active:scale-90 group relative"
              >
                <Plus size={20} strokeWidth={3} />
                <div className="absolute left-full ml-3 px-3 py-1.5 bg-gray-800 text-white text-[10px] rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity font-bold uppercase tracking-widest z-[100] whitespace-nowrap shadow-xl border border-gray-700">
                  New Workspace
                </div>
              </button>
            )}
          </div>
        </div>

        {/* Workspace Content List */}
        <div className="flex-1 flex flex-col bg-white border-r border-gray-100 min-w-0">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/30">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-indigo-50 rounded-lg text-indigo-600">
                <LayoutGrid size={16} strokeWidth={2.5} />
              </div>
              <span className="text-sm font-black text-gray-900 uppercase tracking-widest truncate">Navigator</span>
            </div>
            <button onClick={onClose} className="md:hidden p-2 bg-gray-50 rounded-xl text-gray-400"><X size={16} /></button>
          </div>

          <div className="p-4 space-y-4">
            <div className="flex gap-2">
              <button onClick={() => onAddFile(undefined)} className="flex-1 flex items-center justify-center gap-2 py-3 bg-gray-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-black transition-colors active:scale-95">
                <Plus size={14} strokeWidth={3} /> New Doc
              </button>
              <button onClick={() => setIsAddingFolder(true)} className="p-3 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-colors active:scale-95"><FolderPlus size={18} /></button>
            </div>

            {isAddingFolder && (
              <form onSubmit={(e) => { e.preventDefault(); if(newFolderName.trim()){onAddFolder(newFolderName.trim()); setNewFolderName(''); setIsAddingFolder(false);}}} className="relative animate-in slide-in-from-top-2 duration-200">
                <input 
                  autoFocus value={newFolderName} onChange={e => setNewFolderName(e.target.value)}
                  placeholder="Collection Name..." className="w-full px-4 py-2.5 bg-indigo-50 border border-indigo-100 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <button type="button" onClick={() => setIsAddingFolder(false)} className="absolute right-3 top-1/2 -translate-y-1/2 text-indigo-300"><X size={14} /></button>
              </form>
            )}

            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-300" size={14} />
              <input type="text" placeholder="Search entries..." className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/10" />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 space-y-1 pb-10 no-scrollbar">
            {folders.length === 0 && files.filter(f => !f.folderId).length === 0 && (
              <div className="px-4 py-16 text-center">
                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-gray-100">
                  <Library size={24} className="text-gray-200" />
                </div>
                <h4 className="text-[11px] font-black text-gray-900 uppercase tracking-widest mb-1">Empty Workspace</h4>
                <p className="text-[10px] font-medium text-gray-400">Start by adding a collection or document.</p>
              </div>
            )}
            
            {folders.map(folder => (
              <div key={folder.id}>
                <div onClick={() => toggleFolder(folder.id)} className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-gray-50 cursor-pointer group">
                  <div className="text-gray-400">{expandedFolders[folder.id] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</div>
                  <Folder size={12} className="text-amber-500" fill="currentColor" />
                  <span className="flex-1 text-[10px] font-black text-gray-500 uppercase tracking-widest truncate">{folder.name}</span>
                  <div className="flex opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.stopPropagation(); onPlayFolder(folder.id); }} className="p-1 text-indigo-500 hover:text-indigo-700"><PlayCircle size={14} /></button>
                    <button onClick={(e) => { e.stopPropagation(); onDeleteFolder(folder.id); }} className="p-1 text-gray-300 hover:text-red-500"><Trash2 size={12} /></button>
                  </div>
                </div>
                {expandedFolders[folder.id] && files.filter(f => f.folderId === folder.id).map(f => <FileItem key={f.id} file={f} indent />)}
              </div>
            ))}
            
            {(files.filter(f => !f.folderId).length > 0 || folders.length > 0) && (
              <div className="pt-2 border-t border-gray-50">
                <div onClick={() => toggleFolder('root')} className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-gray-50 cursor-pointer group">
                  <div className="text-gray-400">{expandedFolders['root'] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}</div>
                  <Library size={12} className="text-indigo-400" />
                  <span className="flex-1 text-[10px] font-black text-gray-500 uppercase tracking-widest">Library Root</span>
                </div>
                {expandedFolders['root'] && files.filter(f => !f.folderId).map(f => <FileItem key={f.id} file={f} indent />)}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default FileSidebar;
