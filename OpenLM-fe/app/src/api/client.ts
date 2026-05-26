/* ── OpenLM API Client ──────────────────────────────────────── */

import type { Project, DocumentFile, AskResponse } from '../types';

const BASE_URL = 'http://localhost:4000';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...options?.headers,
    },
  });
  if (!res.ok) {
    const error = await res.text().catch(() => res.statusText);
    throw new Error(`API Error ${res.status}: ${error}`);
  }
  return res.json();
}

/* ── Health ──────────────────────────────────────────────────── */
export async function checkHealth(): Promise<{ status: string }> {
  return request('/health');
}

/* ── Projects ───────────────────────────────────────────────── */
export async function getProjects(): Promise<Project[]> {
  const data = await request<{ projects: Project[] } | Project[]>('/api/projects');
  if (Array.isArray(data)) return data;
  return data.projects ?? [];
}

export async function getProject(projectId: string): Promise<Project> {
  const data = await request<{ project: Project } | Project>(`/api/projects/${projectId}`);
  if ('project' in data && data.project) return data.project;
  return data as Project;
}

export async function createProject(body: { name: string; description: string }): Promise<Project> {
  const data = await request<{ project: Project } | Project>('/api/projects', {
    method: 'POST',
    body: JSON.stringify(body),
  });
  if ('project' in data && data.project) return data.project;
  return data as Project;
}

/* ── Documents ──────────────────────────────────────────────── */
export async function getDocuments(projectId: string): Promise<DocumentFile[]> {
  const data = await request<{ documents: DocumentFile[] } | DocumentFile[]>(
    `/api/projects/${projectId}/documents`
  );
  if (Array.isArray(data)) return data;
  return data.documents ?? [];
}

export async function uploadDocument(
  projectId: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<DocumentFile> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE_URL}/api/projects/${projectId}/documents`);

    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });
    }

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText);
          resolve(data.document ?? data);
        } catch {
          resolve(JSON.parse(xhr.responseText));
        }
      } else {
        reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Upload network error')));
    xhr.addEventListener('abort', () => reject(new Error('Upload aborted')));

    const formData = new FormData();
    formData.append('file', file);
    xhr.send(formData);
  });
}

export async function deleteDocument(projectId: string, documentId: string): Promise<void> {
  await fetch(`${BASE_URL}/api/projects/${projectId}/documents/${documentId}`, {
    method: 'DELETE',
  });
}

/* ── Q&A ────────────────────────────────────────────────────── */
export async function askQuestion(projectId: string, question: string): Promise<AskResponse> {
  const data = await request<AskResponse>(`/api/projects/${projectId}/ask`, {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
  return data;
}

/* ── Polling helper for document status ─────────────────────── */
export async function pollDocumentStatus(
  projectId: string,
  documentId: string,
  intervalMs = 2000,
  maxAttempts = 60
): Promise<DocumentFile> {
  for (let i = 0; i < maxAttempts; i++) {
    const docs = await getDocuments(projectId);
    const doc = docs.find(d => d.id === documentId);
    if (doc && (doc.status === 'ready' || doc.status === 'failed')) {
      return doc;
    }
    await new Promise(r => setTimeout(r, intervalMs));
  }
  throw new Error('Polling timeout: document never finished processing');
}
