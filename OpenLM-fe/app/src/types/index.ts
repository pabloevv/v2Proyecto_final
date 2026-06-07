/* OpenLM types — aligned with backend shapes */

export type AccentPalette = 'legal' | 'finance' | 'hr' | 'eng' | 'ops' | 'marketing';

export interface AccentColors {
  name: string;
  hue: string;
  soft: string;
  text: string;
  glow: string;
}

export type IconName =
  | 'search' | 'plus' | 'arrow-up' | 'arrow-right' | 'check' | 'lock'
  | 'mail' | 'sparkle' | 'upload' | 'file' | 'file-text' | 'folder'
  | 'scale' | 'chart' | 'users' | 'cpu' | 'workflow' | 'megaphone'
  | 'sun' | 'moon' | 'dots' | 'home' | 'clock' | 'settings' | 'quote'
  | 'trash' | 'x';

export type BackendDocumentKind =
  | 'pdf' | 'markdown' | 'text' | 'docx' | 'xlsx' | 'image' | 'url';

/* Backend project record */
export interface BackendProject {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

/* Frontend-enriched project (BE fields + UI metadata stored client-side) */
export interface Project extends BackendProject {
  accent: AccentPalette;
  icon: IconName;
  department?: string;
}

/* Backend document statuses */
export type BackendDocStatus = 'processing' | 'processed' | 'error';
/* UI status surfaced in pills */
export type UiStatus = 'Ready' | 'Processing' | 'Failed' | 'Empty';

export interface BackendDocument {
  id: string;
  projectId: string;
  name: string;
  originalName: string;
  pageCount: number;
  chunksCreated: number;
  status: BackendDocStatus;
  createdAt: string;
  kind?: BackendDocumentKind;
  mimeType?: string;
  sourceUrl?: string;
  storedFilename?: string;
}

/* Workspace document — BE record + derived display fields */
export interface NotebookDocument extends BackendDocument {
  sizeLabel: string;
}

export interface BackendSource {
  documentId: string;
  documentName: string;
  pageNumber: number;
  locationLabel: string;
  chunkId: string;
  score: number;
  /** Exact passage the AI used — cached so the user can inspect it offline. */
  content?: string;
}

export type AskStatus = 'answered' | 'blocked' | 'error';

export interface AskResult {
  status: AskStatus;
  answer: string;
  sources: BackendSource[];
}

/* Chat message types (FE only, persisted in localStorage per notebook) */
export interface UserMessage {
  id: string;
  role: 'user';
  content: string;
}

export interface AssistantMessage {
  id: string;
  role: 'assistant';
  content: string;
  sources: BackendSource[];
  blocked: boolean;
}

export type ChatMessage = UserMessage | AssistantMessage;

export interface SessionUser {
  email: string;
  name: string;
}

export interface UploadEntry {
  id: string;
  name: string;
  stage: number;
  progress: number;
}
