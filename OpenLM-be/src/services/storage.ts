import fs from "fs/promises";
import path from "path";
import type { DocumentKind } from "./document-extractor";

// ──── Types ────
export interface ProjectRecord {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentRecord {
  id: string;
  projectId: string;
  name: string;
  originalName: string;
  pageCount: number;
  chunksCreated: number;
  status: "processing" | "processed" | "error";
  createdAt: string;
  kind?: DocumentKind;
  mimeType?: string;
  sourceUrl?: string;
  storedFilename?: string;
}

export interface ChunkRecord {
  id: string;
  documentId: string;
  projectId: string;
  content: string;
  pageNumber: number;
  locationLabel?: string;
  chunkIndex: number;
  tokenEstimate: number;
  /** Optional semantic embedding vector. Absent on chunks ingested before
   *  embeddings were enabled or when the embedding call failed — retrieval
   *  falls back to lexical scoring for those. */
  embedding?: number[];
}

export interface ProfileRecord {
  email: string;
  name: string;
  updatedAt: string;
}

export interface DbSchema {
  projects: ProjectRecord[];
  documents: DocumentRecord[];
  chunks: ChunkRecord[];
  profiles: ProfileRecord[];
}

// ──── Paths ────
const STORAGE_DIR = path.resolve(process.cwd(), "storage");
const DB_PATH = path.join(STORAGE_DIR, "db.json");
const FILES_DIR = path.join(STORAGE_DIR, "files");
const UPLOADS_DIR = path.join(STORAGE_DIR, "uploads");
const PROJECTS_DIR = path.join(STORAGE_DIR, "projects");

// ──── Initialization ────
export async function initStorage(): Promise<void> {
  await fs.mkdir(STORAGE_DIR, { recursive: true });
  await fs.mkdir(FILES_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.mkdir(PROJECTS_DIR, { recursive: true });

  try {
    await fs.access(DB_PATH);
  } catch {
    const initial: DbSchema = { projects: [], documents: [], chunks: [], profiles: [] };
    await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2), "utf-8");
    console.log("📦 Initialized storage/db.json");
  }
}

// ──── Read / Write DB ────
async function readDb(): Promise<DbSchema> {
  const raw = await fs.readFile(DB_PATH, "utf-8");
  const db = JSON.parse(raw) as Partial<DbSchema>;
  // Normalize so older db.json files (missing newer collections) stay valid.
  db.projects ??= [];
  db.documents ??= [];
  db.chunks ??= [];
  db.profiles ??= [];
  return db as DbSchema;
}

async function writeDb(db: DbSchema): Promise<void> {
  await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

// ──── Projects ────
export async function getProjects(): Promise<ProjectRecord[]> {
  const db = await readDb();
  return db.projects;
}

export async function getProjectById(
  id: string
): Promise<ProjectRecord | undefined> {
  const db = await readDb();
  return db.projects.find((p) => p.id === id);
}

export async function createProject(
  project: ProjectRecord
): Promise<ProjectRecord> {
  const db = await readDb();
  db.projects.push(project);
  await writeDb(db);
  await ensureProjectStorage(project.id);
  return project;
}

export async function updateProject(
  id: string,
  updates: Partial<Pick<ProjectRecord, "name" | "description">>
): Promise<ProjectRecord | undefined> {
  const db = await readDb();
  const idx = db.projects.findIndex((p) => p.id === id);
  if (idx === -1) return undefined;
  db.projects[idx] = {
    ...db.projects[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  await writeDb(db);
  return db.projects[idx];
}

export async function deleteProject(id: string): Promise<boolean> {
  const db = await readDb();
  const idx = db.projects.findIndex((p) => p.id === id);
  if (idx === -1) return false;
  db.projects.splice(idx, 1);
  // Also delete associated documents and chunks
  db.documents = db.documents.filter((d) => d.projectId !== id);
  db.chunks = db.chunks.filter((c) => c.projectId !== id);
  await writeDb(db);
  await fs.rm(getProjectStorageDir(id), { recursive: true, force: true });
  return true;
}

// ──── Documents ────
export async function getDocumentsByProject(
  projectId: string
): Promise<DocumentRecord[]> {
  const db = await readDb();
  return db.documents.filter((d) => d.projectId === projectId);
}

export async function getDocumentById(
  id: string
): Promise<DocumentRecord | undefined> {
  const db = await readDb();
  return db.documents.find((d) => d.id === id);
}

export async function createDocument(
  doc: DocumentRecord
): Promise<DocumentRecord> {
  const db = await readDb();
  db.documents.push(doc);
  await writeDb(db);
  return doc;
}

export async function updateDocument(
  id: string,
  updates: Partial<DocumentRecord>
): Promise<DocumentRecord | undefined> {
  const db = await readDb();
  const idx = db.documents.findIndex((d) => d.id === id);
  if (idx === -1) return undefined;
  db.documents[idx] = { ...db.documents[idx], ...updates };
  await writeDb(db);
  return db.documents[idx];
}

export async function deleteDocument(id: string): Promise<boolean> {
  const db = await readDb();
  const idx = db.documents.findIndex((d) => d.id === id);
  if (idx === -1) return false;
  db.documents.splice(idx, 1);
  // Also delete associated chunks
  db.chunks = db.chunks.filter((c) => c.documentId !== id);
  await writeDb(db);
  return true;
}

// ──── Chunks ────
export async function getChunksByProject(
  projectId: string
): Promise<ChunkRecord[]> {
  const db = await readDb();
  return db.chunks.filter((c) => c.projectId === projectId);
}

export async function getChunksByDocument(
  documentId: string
): Promise<ChunkRecord[]> {
  const db = await readDb();
  return db.chunks.filter((c) => c.documentId === documentId);
}

export async function saveChunks(chunks: ChunkRecord[]): Promise<void> {
  const db = await readDb();
  db.chunks.push(...chunks);
  await writeDb(db);
}

export async function deleteChunksByDocument(
  documentId: string
): Promise<void> {
  const db = await readDb();
  db.chunks = db.chunks.filter((c) => c.documentId !== documentId);
  await writeDb(db);
}

// ──── Profiles ────
export async function getProfileByEmail(
  email: string
): Promise<ProfileRecord | undefined> {
  const db = await readDb();
  const key = email.trim().toLowerCase();
  return db.profiles.find((p) => p.email.toLowerCase() === key);
}

export async function upsertProfile(
  email: string,
  name: string
): Promise<ProfileRecord> {
  const db = await readDb();
  const key = email.trim().toLowerCase();
  const record: ProfileRecord = {
    email: email.trim(),
    name: name.trim(),
    updatedAt: new Date().toISOString(),
  };
  const idx = db.profiles.findIndex((p) => p.email.toLowerCase() === key);
  if (idx === -1) db.profiles.push(record);
  else db.profiles[idx] = record;
  await writeDb(db);
  return record;
}

// ──── File Paths ────
export function getUploadPath(filename: string): string {
  return path.join(UPLOADS_DIR, filename);
}

export function getProjectsDir(): string {
  return PROJECTS_DIR;
}

export function getProjectStorageDir(projectId: string): string {
  return path.join(PROJECTS_DIR, projectId);
}

export function getProjectUploadsDir(projectId: string): string {
  return path.join(getProjectStorageDir(projectId), "uploads");
}

export function getProjectUploadPath(
  projectId: string,
  filename: string
): string {
  return path.join(getProjectUploadsDir(projectId), filename);
}

export async function ensureProjectStorage(projectId: string): Promise<void> {
  await fs.mkdir(getProjectStorageDir(projectId), { recursive: true });
  await fs.mkdir(getProjectUploadsDir(projectId), { recursive: true });
}

/**
 * Resolve a stored upload across known locations. Newer uploads land in the
 * per-project uploads dir; older ones used the global uploads dir. Returns the
 * first existing absolute path, or null if the file is gone.
 */
export async function resolveStoredFilePath(
  projectId: string,
  filename: string
): Promise<string | null> {
  const candidates = [
    getProjectUploadPath(projectId, filename),
    getUploadPath(filename),
  ];
  for (const candidate of candidates) {
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      // try next candidate
    }
  }
  return null;
}

export function getFilesDir(): string {
  return FILES_DIR;
}

export function getUploadsDir(): string {
  return UPLOADS_DIR;
}
