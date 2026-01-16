
export interface Workspace {
  id: string;
  name: string;
  updated: string;
}

export interface Folder {
  id: string;
  name: string;
  updated: string;
  workspaceId: string; // Hierarchy: Workspace -> Folder
}

export interface FileMetadata {
  id: string;
  name: string;
  path: string;
  content: string;
  notes?: string;
  briefing?: string;
  lastChunkIndex?: number;
  isReadOnly?: boolean;
  size: number;
  updated: string;
  url?: string;
  folderId?: string; 
  workspaceId: string; // Root reference for workspace-level filtering
}

export interface Voice {
  voice_id: string;
  name: string;
  category: string;
  preview_url: string;
}

export enum ReaderStatus {
  IDLE = 'IDLE',
  FETCHING = 'FETCHING',
  READING = 'READING',
  PAUSED = 'PAUSED',
  ERROR = 'ERROR'
}

export interface AppSettings {
  elevenLabsApiKey: string;
  defaultVoiceId: string;
  stability: number;
  similarity: number;
}

export interface TTSChunk {
  text: string;
  audioUrl?: string;
}
