
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Header from './components/Header';
import FileSidebar from './components/FileSidebar';
import Reader from './components/Reader';
import SettingsModal from './components/SettingsModal';
import GlobalChat from './components/GlobalChat';
import { FileMetadata, AppSettings, Folder, Workspace } from './types';
import { listFiles, saveFile, deleteFile, listFolders, saveFolder, deleteFolder, listWorkspaces, saveWorkspace, deleteWorkspace } from './services/firebase';
import { X, Save, FileEdit, NotebookPen, Plus, Loader2, Folder as FolderIcon, ChevronDown } from 'lucide-react';

const FileEditor: React.FC<{ 
  file?: Partial<FileMetadata> | null; 
  folders: Folder[];
  workspaceId: string;
  onSave: (f: Partial<FileMetadata>) => void; 
  onClose: () => void 
}> = ({ file, folders, workspaceId, onSave, onClose }) => {
  const [name, setName] = useState(file?.name || '');
  const [content, setContent] = useState(file?.content || '');
  const [folderId, setFolderId] = useState(file?.folderId || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) return alert("Please provide a filename.");
    setIsSaving(true);
    await onSave({ 
      id: file?.id, 
      workspaceId,
      name: name.endsWith('.md') ? name : `${name}.md`, 
      content,
      folderId: folderId || undefined
    });
    setIsSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-gray-900/60 backdrop-blur-md p-4 animate-in fade-in">
      <div className="bg-white w-full max-w-4xl h-[90vh] rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95">
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
          <div className="flex-1 flex items-center gap-3 mr-4">
            <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-lg shrink-0"><FileEdit size={20} strokeWidth={2.5}/></div>
            <input 
              value={name} 
              onChange={e => setName(e.target.value)} 
              className="bg-transparent border-none font-black text-gray-900 focus:ring-0 text-xl w-full placeholder:text-gray-300" 
              placeholder="Filename..." 
              autoFocus
            />
          </div>
          <button onClick={onClose} className="p-2.5 text-gray-400 bg-gray-100 rounded-full active:scale-90 transition-all"><X size={20}/></button>
        </div>
        
        <div className="px-6 py-3 border-b border-gray-50 bg-indigo-50/20 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black text-indigo-400 uppercase tracking-[0.2em] ml-1">Assigned Collection</span>
            <div className="relative">
              <select 
                value={folderId} 
                onChange={e => setFolderId(e.target.value)}
                className="pl-3 pr-8 py-1.5 bg-white border border-indigo-100 rounded-lg text-[11px] font-black uppercase tracking-widest text-indigo-600 focus:ring-2 focus:ring-indigo-500/20 appearance-none cursor-pointer shadow-sm"
              >
                <option value="">General Library</option>
                {folders.map(f => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-indigo-300 pointer-events-none" />
            </div>
          </div>
        </div>

        <textarea 
          value={content} 
          onChange={e => setContent(e.target.value)} 
          className="flex-1 p-6 md:p-10 text-lg font-sans border-none focus:ring-0 bg-white text-gray-800 leading-relaxed resize-none placeholder:text-gray-300" 
          placeholder="Narrative content..." 
        />
        
        <div className="px-6 py-5 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          <button onClick={onClose} className="text-sm font-black text-gray-400 uppercase tracking-widest px-4">Cancel</button>
          <button 
            onClick={handleSave} 
            disabled={isSaving} 
            className="flex items-center gap-2 px-8 py-3.5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl disabled:opacity-50 transition-all text-sm uppercase tracking-widest"
          >
            {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18}/>}
            Save Document
          </button>
        </div>
      </div>
    </div>
  );
};

const App: React.FC = () => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>('ws-default');
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [selectedFile, setSelectedFile] = useState<FileMetadata | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isGlobalChatOpen, setIsGlobalChatOpen] = useState(false);
  const [isAutoPlayEnabled, setIsAutoPlayEnabled] = useState(false);
  const [playlistFolderId, setPlaylistFolderId] = useState<string | null>(null);
  const [playlistNonce, setPlaylistNonce] = useState(0);
  const [editorState, setEditorState] = useState<{ open: boolean; file: Partial<FileMetadata> | null }>({ open: false, file: null });
  
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('lumina_settings');
    return saved ? JSON.parse(saved) : { 
      elevenLabsApiKey: '', 
      defaultVoiceId: 'SGbOfpm28edC83pZ9iGb', 
      stability: 0.5, 
      similarity: 0.75 
    };
  });

  useEffect(() => { 
    localStorage.setItem('lumina_settings', JSON.stringify(settings)); 
  }, [settings]);
  
  const refreshData = async () => {
    setIsLoading(true);
    const [wsList, fileList, folderList] = await Promise.all([
      listWorkspaces(),
      listFiles(),
      listFolders()
    ]);
    setWorkspaces(wsList);
    setFiles(fileList);
    setFolders(folderList);
    
    // Safety check for active workspace
    if (!wsList.find(w => w.id === activeWorkspaceId)) {
      setActiveWorkspaceId(wsList[0]?.id || 'ws-default');
    }
    setIsLoading(false);
  };

  useEffect(() => { refreshData(); }, []);

  // Filtered views based on active workspace
  const workspaceFolders = useMemo(() => folders.filter(f => f.workspaceId === activeWorkspaceId), [folders, activeWorkspaceId]);
  const workspaceFiles = useMemo(() => files.filter(f => f.workspaceId === activeWorkspaceId), [files, activeWorkspaceId]);

  const handleSaveFile = async (data: Partial<FileMetadata>) => {
    const saved = await saveFile({ ...data, workspaceId: activeWorkspaceId });
    await refreshData();
    setSelectedFile(saved);
  };

  const handleUpdateSelectedFile = (updated: FileMetadata) => {
    setSelectedFile(updated);
    setFiles(prev => prev.map(f => f.id === updated.id ? updated : f));
  };

  const handleDeleteFile = async (id: string) => {
    await deleteFile(id);
    if (selectedFile?.id === id) setSelectedFile(null);
    await refreshData();
  };

  const handleAddFolder = async (name: string) => {
    await saveFolder({ name, workspaceId: activeWorkspaceId });
    await refreshData();
  };

  const handleDeleteFolder = async (id: string) => {
    await deleteFolder(id);
    await refreshData();
  };

  const handleAddWorkspace = async (name: string) => {
    const ws = await saveWorkspace({ name });
    await refreshData();
    setActiveWorkspaceId(ws.id);
  };

  const handleDeleteWorkspace = async (id: string) => {
    if (workspaces.length <= 1) return alert("Cannot delete the only workspace.");
    await deleteWorkspace(id);
    await refreshData();
  };

  const handlePlayFolder = (folderId?: string) => {
    const targetFiles = folderId ? workspaceFiles.filter(f => f.folderId === folderId) : workspaceFiles.filter(f => !f.folderId);
    if (targetFiles.length > 0) {
      setPlaylistFolderId(folderId || 'root'); 
      setIsAutoPlayEnabled(true);
      setPlaylistNonce(n => n + 1);
      setSelectedFile(targetFiles[0]);
    }
  };

  const playNextFile = useCallback(() => {
    if (!selectedFile) return;
    const targets = playlistFolderId 
      ? (playlistFolderId === 'root' ? workspaceFiles.filter(f => !f.folderId) : workspaceFiles.filter(f => f.folderId === playlistFolderId))
      : workspaceFiles;

    if (targets.length === 0) return;
    const idx = targets.findIndex(f => f.id === selectedFile.id);
    setSelectedFile(targets[(idx + 1) % targets.length]);
    setPlaylistNonce(n => n + 1);
  }, [selectedFile, workspaceFiles, playlistFolderId]);

  const playPrevFile = useCallback(() => {
    if (!selectedFile) return;
    const targets = playlistFolderId 
      ? (playlistFolderId === 'root' ? workspaceFiles.filter(f => !f.folderId) : workspaceFiles.filter(f => f.folderId === playlistFolderId))
      : workspaceFiles;

    if (targets.length === 0) return;
    const idx = targets.findIndex(f => f.id === selectedFile.id);
    setSelectedFile(targets[(idx - 1 + targets.length) % targets.length]);
    setPlaylistNonce(n => n + 1);
  }, [selectedFile, workspaceFiles, playlistFolderId]);

  return (
    <Router>
      <div className="flex flex-col h-screen-safe overflow-hidden bg-gray-50">
        <Header 
          onOpenSettings={() => setIsSettingsOpen(true)} 
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)} 
          onOpenGlobalChat={() => setIsGlobalChatOpen(true)}
          activeWorkspaceName={workspaces.find(w => w.id === activeWorkspaceId)?.name || 'Library'}
        />
        <div className="flex flex-1 overflow-hidden relative">
          <FileSidebar 
            workspaces={workspaces}
            activeWorkspaceId={activeWorkspaceId}
            onSelectWorkspace={(id) => { setActiveWorkspaceId(id); setSelectedFile(null); setIsAutoPlayEnabled(false); }}
            onAddWorkspace={handleAddWorkspace}
            onDeleteWorkspace={handleDeleteWorkspace}
            files={workspaceFiles} 
            folders={workspaceFolders}
            selectedFile={selectedFile} 
            onSelectFile={(f) => { setSelectedFile(f); setIsSidebarOpen(false); setIsAutoPlayEnabled(false); }}
            onAddFile={(fid) => setEditorState({ open: true, file: fid ? { folderId: fid } : null })}
            onEditFile={(f) => setEditorState({ open: true, file: f })}
            onDeleteFile={handleDeleteFile}
            onAddFolder={handleAddFolder}
            onDeleteFolder={handleDeleteFolder}
            onPlayFolder={handlePlayFolder}
            onOpenGlobalChat={() => setIsGlobalChatOpen(true)}
            isLoading={isLoading}
            isOpen={isSidebarOpen}
            onClose={() => setIsSidebarOpen(false)}
          />
          <main className="flex-1 overflow-y-auto bg-white relative">
            <Routes>
              <Route 
                path="/" 
                element={
                  selectedFile ? (
                    <Reader 
                      file={selectedFile} 
                      settings={settings} 
                      onNextFile={playNextFile} 
                      onPrevFile={playPrevFile} 
                      onUpdateFile={handleUpdateSelectedFile}
                      autoStart={isAutoPlayEnabled}
                      nonce={playlistNonce}
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-gray-400 p-8 text-center animate-in fade-in">
                      <div className="p-12 bg-indigo-50/50 rounded-full mb-8 relative">
                        <NotebookPen size={64} className="text-indigo-200" />
                        <div className="absolute -bottom-2 -right-2 bg-indigo-600 text-white p-3 rounded-2xl shadow-xl">
                            <Plus size={24} strokeWidth={3} />
                        </div>
                      </div>
                      <h2 className="text-2xl font-black text-gray-900 tracking-tight">Workspace Ready</h2>
                      <p className="mt-3 text-sm text-gray-500 max-w-[240px] font-medium leading-relaxed">Select a document within "{workspaces.find(w => w.id === activeWorkspaceId)?.name}" to begin.</p>
                      <button 
                        onClick={() => setEditorState({ open: true, file: null })}
                        className="mt-10 px-10 py-4 bg-indigo-600 text-white text-sm font-black rounded-2xl shadow-xl hover:bg-indigo-700 active:scale-95 uppercase tracking-widest"
                      >
                        Create Document
                      </button>
                    </div>
                  )
                } 
              />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          
          {isGlobalChatOpen && (
            <GlobalChat 
              files={workspaceFiles} 
              folders={workspaceFolders} 
              workspaceName={workspaces.find(w => w.id === activeWorkspaceId)?.name || 'Library'}
              onClose={() => setIsGlobalChatOpen(false)} 
            />
          )}
        </div>
        
        {isSettingsOpen && <SettingsModal settings={settings} onSave={setSettings} onClose={() => setIsSettingsOpen(false)} />}
        {editorState.open && (
          <FileEditor 
            file={editorState.file} 
            folders={workspaceFolders}
            workspaceId={activeWorkspaceId}
            onSave={handleSaveFile} 
            onClose={() => setEditorState({ open: false, file: null })} 
          />
        )}
      </div>
    </Router>
  );
};

export default App;
