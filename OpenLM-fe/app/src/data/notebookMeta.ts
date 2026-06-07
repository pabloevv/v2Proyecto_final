/* Per-project UI metadata (accent, icon, department) stored in localStorage
   since the backend project record does not carry them. */

import type { AccentPalette, IconName } from '../types/index.ts';
import type { ThemeMode } from '../theme/tokens.ts';

export interface NotebookMeta {
  accent: AccentPalette;
  icon: IconName;
  department?: string;
}

const STORAGE_KEY = 'openlm-notebook-meta';
const ACCENT_KEYS: AccentPalette[] = ['legal', 'finance', 'hr', 'eng', 'ops', 'marketing'];
const ACCENT_ICON: Record<AccentPalette, IconName> = {
  legal: 'scale',
  finance: 'chart',
  hr: 'users',
  eng: 'cpu',
  ops: 'workflow',
  marketing: 'megaphone',
};

function readAll(): Record<string, NotebookMeta> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function writeAll(map: Record<string, NotebookMeta>): void {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(map)); } catch { /* ignore */ }
}

export function getMeta(projectId: string): NotebookMeta {
  const map = readAll();
  if (map[projectId]) return map[projectId];
  return autoAssign(projectId);
}

export function setMeta(projectId: string, meta: NotebookMeta): void {
  const map = readAll();
  map[projectId] = meta;
  writeAll(map);
}

export function removeMeta(projectId: string): void {
  const map = readAll();
  delete map[projectId];
  writeAll(map);
}

/* Auto-assign a stable accent + icon from the project id hash so unseen
   projects still get a consistent theme. */
export function autoAssign(projectId: string): NotebookMeta {
  let hash = 0;
  for (let i = 0; i < projectId.length; i++) {
    hash = (hash * 31 + projectId.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % ACCENT_KEYS.length;
  const accent = ACCENT_KEYS[idx];
  return { accent, icon: ACCENT_ICON[accent] };
}

export const ALL_ACCENTS = ACCENT_KEYS;
export const DEFAULT_ICON_FOR_ACCENT = ACCENT_ICON;

/* Session helpers */
const SESSION_KEY = 'openlm-session';

export interface SessionState {
  user: { email: string; name: string } | null;
  mode: ThemeMode;
}

export function readSession(): SessionState {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return { user: null, mode: 'light' };
    const parsed = JSON.parse(raw);
    return {
      user: parsed.user ?? null,
      mode: parsed.mode === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return { user: null, mode: 'light' };
  }
}

export function writeSession(s: SessionState): void {
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch { /* ignore */ }
}

/* Chat persistence per notebook */
import type { ChatMessage } from '../types/index.ts';

const CHAT_KEY = (projectId: string) => `openlm-chat-${projectId}`;

export function readChat(projectId: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(CHAT_KEY(projectId));
    if (!raw) return [];
    return JSON.parse(raw) as ChatMessage[];
  } catch {
    return [];
  }
}

export function writeChat(projectId: string, messages: ChatMessage[]): void {
  try { localStorage.setItem(CHAT_KEY(projectId), JSON.stringify(messages)); } catch { /* ignore */ }
}
