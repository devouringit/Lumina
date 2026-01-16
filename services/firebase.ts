
import { FileMetadata, Folder, Workspace } from '../types';

let MOCK_WORKSPACES: Workspace[] = JSON.parse(localStorage.getItem('lumina_workspaces') || '[]');
let MOCK_FOLDERS: Folder[] = JSON.parse(localStorage.getItem('lumina_folders') || '[]');
let MOCK_DB: FileMetadata[] = JSON.parse(localStorage.getItem('lumina_db') || '[]');

// Initialize default workspace if none exists
if (MOCK_WORKSPACES.length === 0) {
  const defaultWs = {
    id: 'ws-default',
    name: 'General Workspace',
    updated: new Date().toISOString()
  };
  MOCK_WORKSPACES.push(defaultWs);
  
  if (MOCK_DB.length === 0) {
    MOCK_DB.push({
      id: '1',
      workspaceId: 'ws-default',
      name: 'Introduction to Lumina.md',
      path: 'docs/intro.md',
      content: '# Welcome to Lumina\n\nThis is a neural reader with Workspace-level hierarchy.',
      notes: 'Initial welcome document.',
      isReadOnly: false,
      size: 1024,
      updated: new Date().toISOString(),
    });
  }
  localStorage.setItem('lumina_workspaces', JSON.stringify(MOCK_WORKSPACES));
  localStorage.setItem('lumina_db', JSON.stringify(MOCK_DB));
}

const MOCK_AUDIO_STORAGE: Record<string, string> = JSON.parse(localStorage.getItem('lumina_audio_cache') || '{}');

// Workspaces API
export const listWorkspaces = async (): Promise<Workspace[]> => {
  return [...MOCK_WORKSPACES];
};

export const saveWorkspace = async (ws: Partial<Workspace>): Promise<Workspace> => {
  const now = new Date().toISOString();
  if (ws.id) {
    const idx = MOCK_WORKSPACES.findIndex(w => w.id === ws.id);
    if (idx !== -1) MOCK_WORKSPACES[idx] = { ...MOCK_WORKSPACES[idx], ...ws, updated: now } as Workspace;
  } else {
    const newWs: Workspace = {
      id: 'ws-' + Math.random().toString(36).substr(2, 9),
      name: ws.name || 'New Workspace',
      updated: now,
    };
    MOCK_WORKSPACES.push(newWs);
    ws = newWs;
  }
  localStorage.setItem('lumina_workspaces', JSON.stringify(MOCK_WORKSPACES));
  return ws as Workspace;
};

export const deleteWorkspace = async (id: string): Promise<void> => {
  MOCK_WORKSPACES = MOCK_WORKSPACES.filter(w => w.id !== id);
  MOCK_FOLDERS = MOCK_FOLDERS.filter(f => f.workspaceId !== id);
  MOCK_DB = MOCK_DB.filter(f => f.workspaceId !== id);
  localStorage.setItem('lumina_workspaces', JSON.stringify(MOCK_WORKSPACES));
  localStorage.setItem('lumina_folders', JSON.stringify(MOCK_FOLDERS));
  localStorage.setItem('lumina_db', JSON.stringify(MOCK_DB));
};

// Folders API
export const listFolders = async (): Promise<Folder[]> => {
  return [...MOCK_FOLDERS];
};

export const saveFolder = async (folder: Partial<Folder>): Promise<Folder> => {
  const now = new Date().toISOString();
  if (folder.id) {
    const index = MOCK_FOLDERS.findIndex(f => f.id === folder.id);
    if (index !== -1) {
      MOCK_FOLDERS[index] = { ...MOCK_FOLDERS[index], ...folder, updated: now } as Folder;
    }
  } else {
    const newFolder: Folder = {
      id: Math.random().toString(36).substr(2, 9),
      workspaceId: folder.workspaceId || 'ws-default',
      name: folder.name || 'New Collection',
      updated: now,
    };
    MOCK_FOLDERS.push(newFolder);
    folder = newFolder;
  }
  localStorage.setItem('lumina_folders', JSON.stringify(MOCK_FOLDERS));
  return folder as Folder;
};

export const deleteFolder = async (id: string): Promise<void> => {
  MOCK_FOLDERS = MOCK_FOLDERS.filter(f => f.id !== id);
  localStorage.setItem('lumina_folders', JSON.stringify(MOCK_FOLDERS));
  MOCK_DB = MOCK_DB.map(file => file.folderId === id ? { ...file, folderId: undefined } : file);
  localStorage.setItem('lumina_db', JSON.stringify(MOCK_DB));
};

// Files API
export const listFiles = async (): Promise<FileMetadata[]> => {
  return [...MOCK_DB];
};

export const saveFile = async (file: Partial<FileMetadata>): Promise<FileMetadata> => {
  const now = new Date().toISOString();
  if (file.id) {
    const index = MOCK_DB.findIndex(f => f.id === file.id);
    if (index !== -1) {
      MOCK_DB[index] = { ...MOCK_DB[index], ...file, updated: now } as FileMetadata;
    }
  } else {
    const newFile: FileMetadata = {
      id: Math.random().toString(36).substr(2, 9),
      workspaceId: file.workspaceId || 'ws-default',
      name: file.name || 'Untitled.md',
      path: `docs/${file.name}`,
      content: file.content || '',
      notes: file.notes || '',
      isReadOnly: file.isReadOnly || false,
      size: (file.content || '').length,
      updated: now,
      folderId: file.folderId
    };
    MOCK_DB.push(newFile);
    file = newFile;
  }
  localStorage.setItem('lumina_db', JSON.stringify(MOCK_DB));
  return MOCK_DB.find(f => f.id === (file.id || '')) || MOCK_DB[MOCK_DB.length - 1];
};

export const deleteFile = async (id: string): Promise<void> => {
  MOCK_DB = MOCK_DB.filter(f => f.id !== id);
  localStorage.setItem('lumina_db', JSON.stringify(MOCK_DB));
  Object.keys(MOCK_AUDIO_STORAGE).forEach(key => {
    if (key.startsWith(`${id}_`)) delete MOCK_AUDIO_STORAGE[key];
  });
  localStorage.setItem('lumina_audio_cache', JSON.stringify(MOCK_AUDIO_STORAGE));
};

export const getCachedAudio = async (fileId: string, voiceId: string, chunkIndex: number): Promise<Blob | null> => {
  const cacheKey = `${fileId}_${voiceId}_${chunkIndex}`;
  const base64 = MOCK_AUDIO_STORAGE[cacheKey];
  if (!base64) return null;
  const res = await fetch(base64);
  return res.blob();
};

export const cacheAudio = async (fileId: string, voiceId: string, chunkIndex: number, audioBlob: Blob): Promise<void> => {
  const cacheKey = `${fileId}_${voiceId}_${chunkIndex}`;
  const reader = new FileReader();
  reader.readAsDataURL(audioBlob);
  reader.onloadend = () => {
    MOCK_AUDIO_STORAGE[cacheKey] = reader.result as string;
    localStorage.setItem('lumina_audio_cache', JSON.stringify(MOCK_AUDIO_STORAGE));
  };
};
