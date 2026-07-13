/* Cross-notebook aggregations used by the workspace-wide nav pages
   (All notebooks, Files, Recent questions). */

import * as api from '../api/client.ts';
import { readChat } from './notebookMeta.ts';
import type { BackendDocument, BackendProject, UiStatus } from '../types/index.ts';
import type { Translations } from '../i18n/translations.ts';

export interface NotebookRow {
  project: BackendProject;
  docs: BackendDocument[];
  documentCount: number;
  status: UiStatus;
}

export function statusOf(docs: BackendDocument[]): UiStatus {
  if (docs.length === 0) return 'Empty';
  if (docs.every((d) => d.status === 'processed')) return 'Ready';
  if (docs.some((d) => d.status === 'error')) return 'Failed';
  return 'Processing';
}

export async function loadNotebooks(): Promise<NotebookRow[]> {
  const projects = await api.listProjects();
  const rows = await Promise.all(
    projects.map(async (project) => {
      let docs: BackendDocument[];
      try { docs = await api.listDocuments(project.id); } catch { docs = []; }
      return { project, docs, documentCount: docs.length, status: statusOf(docs) };
    }),
  );
  rows.sort((a, b) => b.project.updatedAt.localeCompare(a.project.updatedAt));
  return rows;
}

export interface FileRow {
  doc: BackendDocument;
  project: BackendProject;
}

export async function loadFiles(): Promise<FileRow[]> {
  const rows = await loadNotebooks();
  const files: FileRow[] = [];
  for (const row of rows) {
    for (const doc of row.docs) files.push({ doc, project: row.project });
  }
  files.sort((a, b) => (b.doc.createdAt || '').localeCompare(a.doc.createdAt || ''));
  return files;
}

export interface RecentQuestion {
  projectId: string;
  projectName: string;
  question: string;
  ts: number;
}

export async function loadRecentQuestions(limit = 60): Promise<RecentQuestion[]> {
  const projects = await api.listProjects();
  const out: RecentQuestion[] = [];
  for (const p of projects) {
    for (const m of readChat(p.id)) {
      if (m.role !== 'user') continue;
      const ts = parseInt(String(m.id).replace(/^m/, ''), 10) || 0;
      out.push({ projectId: p.id, projectName: p.name, question: m.content, ts });
    }
  }
  out.sort((a, b) => b.ts - a.ts);
  return out.slice(0, limit);
}

export function formatRelative(value: string | number, T: Translations): string {
  try {
    const d = new Date(value);
    const diff = Date.now() - d.getTime();
    const min = Math.round(diff / 60000);
    if (min < 1) return T.relativeTime.justNow;
    if (min < 60) return T.relativeTime.minutesAgo(min);
    const hr = Math.round(min / 60);
    if (hr < 24) return T.relativeTime.hoursAgo(hr);
    const day = Math.round(hr / 24);
    if (day < 7) return T.relativeTime.daysAgo(day);
    return d.toLocaleDateString();
  } catch {
    return String(value);
  }
}
