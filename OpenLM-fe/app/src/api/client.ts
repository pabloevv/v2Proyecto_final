/* OpenLM API client — talks to OpenLM-be on http://localhost:4000 */

import type {
  BackendProject,
  BackendDocument,
  AskResult,
} from '../types/index.ts';

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:4000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const isForm = init?.body instanceof FormData;
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(isForm ? {} : { 'Content-Type': 'application/json; charset=utf-8' }),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    let detail: string;
    try { detail = await res.text(); } catch { detail = res.statusText; }
    throw new Error(`API ${res.status}: ${detail}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

/* Health */
export async function checkHealth(): Promise<{ status: string }> {
  return request('/health');
}

/* Profile */
export interface BackendProfile {
  email: string;
  name: string;
  updatedAt: string;
}

export async function getProfile(email: string): Promise<BackendProfile | null> {
  try {
    return await request<BackendProfile>(`/api/profile?email=${encodeURIComponent(email)}`);
  } catch {
    return null; // 404 = no stored profile yet
  }
}

export async function updateProfile(email: string, name: string): Promise<BackendProfile> {
  return request<BackendProfile>('/api/profile', {
    method: 'PUT',
    body: JSON.stringify({ email, name }),
  });
}

/* Projects */
export async function listProjects(): Promise<BackendProject[]> {
  return request<BackendProject[]>('/api/projects');
}

export async function getProject(projectId: string): Promise<BackendProject> {
  return request<BackendProject>(`/api/projects/${projectId}`);
}

export async function createProject(body: { name: string; description: string }): Promise<BackendProject> {
  return request<BackendProject>('/api/projects', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function updateProject(
  projectId: string,
  body: { name?: string; description?: string },
): Promise<BackendProject> {
  return request<BackendProject>(`/api/projects/${projectId}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

/* Documents */
export async function listDocuments(projectId: string): Promise<BackendDocument[]> {
  return request<BackendDocument[]>(`/api/projects/${projectId}/documents`);
}

export interface UploadResponse {
  documentId: string;
  name: string;
  pageCount: number;
  status: string;
  chunksCreated: number;
  kind?: string;
  mimeType?: string;
  sourceUrl?: string;
}

export function uploadDocument(
  projectId: string,
  file: File,
  onProgress?: (pct: number) => void,
): Promise<UploadResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE_URL}/api/projects/${projectId}/documents`);
    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
      });
    }
    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try { resolve(JSON.parse(xhr.responseText)); }
        catch (err) { reject(err); }
      } else {
        reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
      }
    });
    xhr.addEventListener('error', () => reject(new Error('Upload network error')));
    xhr.addEventListener('abort', () => reject(new Error('Upload aborted')));
    const fd = new FormData();
    fd.append('file', file);
    xhr.send(fd);
  });
}

export async function deleteDocument(projectId: string, documentId: string): Promise<void> {
  await request<{ status: string }>(`/api/projects/${projectId}/documents/${documentId}`, {
    method: 'DELETE',
  });
}

export async function renameDocument(
  projectId: string,
  documentId: string,
  name: string,
): Promise<BackendDocument> {
  return request<BackendDocument>(`/api/projects/${projectId}/documents/${documentId}`, {
    method: 'PUT',
    body: JSON.stringify({ name }),
  });
}

/** Direct URL to the stored original file. Append `#page=N` for PDFs to jump. */
export function documentFileUrl(
  projectId: string,
  documentId: string,
  page?: number,
): string {
  const base = `${BASE_URL}/api/projects/${projectId}/documents/${documentId}/file`;
  return page && page > 0 ? `${base}#page=${page}` : base;
}

export async function importUrlDocument(
  projectId: string,
  url: string,
): Promise<UploadResponse> {
  return request<UploadResponse>(`/api/projects/${projectId}/documents/url`, {
    method: 'POST',
    body: JSON.stringify({ url }),
  });
}

/* Q&A */
export async function askQuestion(projectId: string, question: string): Promise<AskResult> {
  return request<AskResult>(`/api/projects/${projectId}/ask`, {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
}

/* Poll until a document leaves the processing state */
export async function pollDocumentReady(
  projectId: string,
  documentId: string,
  intervalMs = 1500,
  maxAttempts = 80,
): Promise<BackendDocument> {
  for (let i = 0; i < maxAttempts; i++) {
    const docs = await listDocuments(projectId);
    const doc = docs.find((d) => d.id === documentId);
    if (doc && (doc.status === 'processed' || doc.status === 'error')) return doc;
    await new Promise((r) => setTimeout(r, intervalMs));
  }
  throw new Error('Polling timeout: document never finished processing');
}
