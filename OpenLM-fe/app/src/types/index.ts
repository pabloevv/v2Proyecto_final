/* ── OpenLM Type Definitions ────────────────────────────────── */

export type AccentPalette = 'legal' | 'finance' | 'hr' | 'eng' | 'ops' | 'marketing';

export interface AccentColors {
  hue: string;
  soft: string;
}

export const ACCENT_PALETTES: Record<AccentPalette, AccentColors> = {
  legal:     { hue: '#4F46E5', soft: '#EEF0FF' },
  finance:   { hue: '#059669', soft: '#ECFDF5' },
  hr:        { hue: '#7C3AED', soft: '#F5F3FF' },
  eng:       { hue: '#0891B2', soft: '#ECFEFF' },
  ops:       { hue: '#D97706', soft: '#FFFBEB' },
  marketing: { hue: '#DB2777', soft: '#FDF2F8' },
};

export type DocumentStatus = 'uploading' | 'extracting' | 'chunking' | 'indexing' | 'ready' | 'failed';
export type ProjectStatus = 'Ready' | 'Processing' | 'Failed';

export interface Project {
  id: string;
  name: string;
  description: string;
  accent: AccentPalette;
  documentCount: number;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentFile {
  id: string;
  projectId: string;
  filename: string;
  fileSize: number;
  mimeType: string;
  status: DocumentStatus;
  chunkCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Chunk {
  id: string;
  documentId: string;
  content: string;
  page: number;
  index: number;
}

export interface Citation {
  documentId: string;
  filename: string;
  chunkContent: string;
  page: number;
  relevance: number;
}

export interface AskResponse {
  answer: string;
  citations: Citation[];
  blocked: boolean;
  blockedReason?: string;
  question: string;
}

export interface UploadProgress {
  file: File;
  status: DocumentStatus;
  progress: number;
  documentId?: string;
  error?: string;
}

/* ── Icon names ────────────────────────────────────────────── */
export type IconName =
  | 'search' | 'plus' | 'arrow-up' | 'arrow-right' | 'check' | 'lock'
  | 'mail' | 'sparkle' | 'upload' | 'file' | 'file-text' | 'folder'
  | 'scale' | 'chart' | 'users' | 'cpu' | 'workflow' | 'megaphone'
  | 'sun' | 'moon' | 'dots' | 'home' | 'clock' | 'settings' | 'quote'
  | 'trash' | 'x' | 'chevron-right' | 'copy' | 'message-circle'
  | 'alert-triangle' | 'book-open' | 'layers' | 'refresh';
