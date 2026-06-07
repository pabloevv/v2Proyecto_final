# OpenLM — Enterprise Notebook Portal

OpenLM is a local-first, **document-grounded** question-answering portal. Teams create
**notebooks** for a business area, upload their files, and ask questions that are answered
**only** from those files — every answer cites the exact page and passage it came from.

> Core rule: **No evidence in the documents, no answer.**
>
> OpenLM is not a general chatbot. If the uploaded files don't contain enough relevant
> information, the backend blocks the request *before* calling the AI and returns a controlled
> refusal instead of using general knowledge.

![Sign in](docs/images/login.jpg)

---

## Table of contents

- [What you get](#what-you-get)
- [The interface, section by section](#the-interface-section-by-section)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Limitations & roadmap](#limitations--roadmap)

---

## What you get

- **Notebooks** — isolated knowledge workspaces, one per project/department.
- **Multi-format ingestion** — PDF, DOCX, XLSX/XLS/CSV, Markdown, TXT, images (OCR), and web URLs.
- **Grounded answers with citations** — responses cite the source document, page, and the exact
  passage; click a citation to read it or open the PDF at that page.
- **Relevance gate** — keyword retrieval scores each chunk; weak/unrelated questions are blocked
  in the backend before any AI call.
- **Fast** — local TF-IDF retrieval + a small, fast model (NVIDIA NIM `llama-3.1-8b-instruct`).
- **Persistent profile** — change your display name; it's stored server-side, not just locally.
- **Local-first** — all runtime data lives under `OpenLM-be/storage/`. No database server.

---

## The interface, section by section

The left sidebar is the primary navigation. Every item is its own page.

### Dashboard

![Dashboard](docs/images/dashboard.jpg)

Landing page after sign-in. Greets you, summarizes how many notebooks and documents you have, and
shows every notebook as a card with its status (`Empty` / `Processing` / `Ready` / `Failed`).
Search, create a **New notebook**, or click a card to open it.

| Sidebar item | Page | What it does |
|---|---|---|
| **Dashboard** | `/dashboard` | Overview + notebook cards + create/search. |
| **All notebooks** | `/notebooks` | Every notebook in a searchable grid. |
| **Recent questions** | `/recent` | All questions you've asked across notebooks (newest first); click one to jump back to its notebook. |
| **Files** | `/files` | Every document across all notebooks; open the file or jump to its notebook. |
| **Teams** | `/teams` | Workspace stats + your member card (owner). |
| **Account** (user card / ⚙) | `/settings` | Edit your display name (persisted to the backend). |

### Workspace (a single notebook)

![Notebook workspace](docs/images/workspace.jpg)

Opening a notebook splits into two panels:

- **Sources** (left) — drag-and-drop or click to upload files, or **Import URL**. Each source shows
  its page/section count, chunk count, and processing status. Hover a source to **rename** (✎) or
  **remove** (🗑) it. The notebook title in the header is **click-to-rename** too.
- **Chat** (right) — ask grounded questions. While answering it shows a step indicator
  (searching → finding sections → checking evidence → drafting) and streams the answer in.

### Asking & citations

![Asking a question](docs/images/answer.jpg)

When an answer arrives:

- Inline `[Source N - Page X]` markers in the text are **colored and clickable**.
- Below the answer, each source is a colored **chip** (`① Document · Page 8`). Click a chip (or an
  inline marker) to open a popover showing the **exact passage** the AI used.
- If the source is a PDF, an **Open Page N** button opens the file at that page.
- The referenced passages are **cached client-side for the last 3 questions**, so reviewing a
  citation costs **zero** extra AI calls.

If nothing relevant is found, the answer is marked **No grounded answer** instead of guessing.

---

## How it works

### Uploading a document

1. The file is received (`multipart/form-data`), validated by extension/MIME, and stored under the
   project's uploads directory. Filenames are decoded to UTF-8 (so accents like `título` survive).
2. Text is extracted per type: **PDF** via `pdfjs-dist`, **DOCX** via `mammoth`, **XLSX/CSV** via
   `xlsx`, **Markdown/TXT** directly, **images** via `tesseract.js` (OCR), **URLs** via `cheerio`.
3. The text is normalized and split into **chunks** with page/section metadata.
4. Chunks are stored in `storage/db.json`; the document is marked `processed`.

### Answering a question

```text
User question
      ↓
Load this project's chunks
      ↓
Score chunks (TF-IDF + phrase/coverage boosts)   ← local, no AI
      ↓
Enough chunks above MIN_RELEVANCE_SCORE? ──No──→ Return "blocked" (no AI call)
      │
     Yes
      ↓
Build limited context from the top chunks
      ↓
Call the AI provider (answer ONLY from context)
      ↓
Return answer + sources (document, page, score, exact passage)
```

The relevance gate is the **primary** protection — the system prompt is only a second layer. This
is what stops prompt injection, general-knowledge leakage, and "answer the obvious question anyway"
behavior.

---

## Tech stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express, TypeScript, `tsx` |
| Frontend | React, TypeScript, Vite, React Router |
| Extraction | `pdfjs-dist`, `mammoth`, `xlsx`, `cheerio`, `tesseract.js` (OCR) |
| Retrieval | In-memory TF-IDF keyword scoring (no vector DB) |
| AI provider | NVIDIA NIM (OpenAI-compatible), default `meta/llama-3.1-8b-instruct` |
| Persistence | Local JSON (`storage/db.json`) + original files on disk |

---

## Project structure

```text
.
├── OpenLM-be/                 # Backend (Express API)
│   ├── src/
│   │   ├── index.ts           # App bootstrap, CORS, route mounting
│   │   ├── routes/            # health, projects, documents, ask, profile
│   │   └── services/          # storage, document-extractor, chunker,
│   │       │                  #   retriever, ask-service, ai-provider
│   │       └── ...
│   ├── scripts/               # one-off maintenance scripts
│   ├── storage/               # runtime data (db.json, uploaded files)
│   └── .env                   # local config (NOT committed)
│
├── OpenLM-fe/app/             # Frontend (React + Vite)
│   └── src/
│       ├── pages/             # Login, Dashboard, AllNotebooks, Recent,
│       │                      #   Files, Teams, Account, Workspace
│       ├── components/        # PortalShell, SourcesPanel, ChatPanel, ...
│       ├── api/client.ts      # typed backend client
│       ├── data/              # localStorage helpers + aggregations
│       └── ui/ theme/ context/
│
├── docs/images/              # README screenshots
└── README.md
```

---

## Getting started

Backend and frontend run as **two processes**.

### 1. Backend

```bash
cd OpenLM-be
npm install
# create .env (see Configuration) — at minimum set NVIDIA_API_KEY
npm run dev          # tsx watch → http://localhost:4000
```

Health check: <http://localhost:4000/health>

### 2. Frontend

```bash
cd OpenLM-fe/app
npm install
npm run dev          # Vite → http://localhost:5173
```

Open <http://localhost:5173>, sign in (demo login — any work email), and create a notebook.

> **Tip:** `npm run dev` uses `tsx watch`, which hot-reloads code changes. Changes to `.env` are
> only read at startup, so restart the backend after editing it.

---

## Configuration

Create `OpenLM-be/.env`:

```env
# AI provider (NVIDIA NIM — OpenAI-compatible)
NVIDIA_API_KEY=nvapi-xxxxxxxxxxxxxxxxxxxxxxxx
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL=meta/llama-3.1-8b-instruct
AI_PROVIDER=nvidia

# Server
PORT=4000
FRONTEND_URL=http://localhost:5173

# Retrieval
MIN_RELEVANCE_SCORE=0.35
MAX_CONTEXT_CHUNKS=8
MAX_CHUNK_SIZE=1200

# Limits
MAX_QUESTION_LENGTH=1000
MAX_UPLOAD_SIZE_MB=20

# OCR language for image files (Tesseract). e.g. eng, spa, eng+spa
OCR_LANG=eng
```

| Variable | Purpose |
|---|---|
| `NVIDIA_API_KEY` | Auth for the NVIDIA NIM API. **Keep it out of version control.** |
| `NVIDIA_MODEL` | Model id. Smaller = faster (`llama-3.1-8b-instruct` ≈ sub-second; larger models are much slower). |
| `MIN_RELEVANCE_SCORE` | Threshold a chunk must beat to count as evidence. Too low → the assistant answers unrelated questions. |
| `MAX_CONTEXT_CHUNKS` | How many chunks are sent to the model. |
| `MAX_CHUNK_SIZE` | Approx. characters per chunk. |
| `MAX_QUESTION_LENGTH` | Caps question length (abuse / injection mitigation). |
| `MAX_UPLOAD_SIZE_MB` | Max upload size. |
| `OCR_LANG` | Tesseract language(s) for image OCR. |

> ⚠️ **Security:** the `.env` holds a live API key. Make sure it is in `.gitignore` and never
> commit or share it. Rotate the key if it leaks.

---

## API reference

```text
GET    /health

GET    /api/projects
POST   /api/projects                                   # create
GET    /api/projects/:projectId
PUT    /api/projects/:projectId                        # rename

GET    /api/projects/:projectId/documents
POST   /api/projects/:projectId/documents             # upload (multipart)
POST   /api/projects/:projectId/documents/url         # import from URL
PUT    /api/projects/:projectId/documents/:documentId # rename document
GET    /api/projects/:projectId/documents/:documentId/file   # serve original (PDF #page=N)
DELETE /api/projects/:projectId/documents/:documentId

POST   /api/projects/:projectId/ask

GET    /api/profile?email=...                          # read display name
PUT    /api/profile                                    # { email, name } upsert
```

### `POST /api/projects/:projectId/ask`

Request:

```json
{ "question": "What does the document say about remote work?" }
```

Answered response:

```json
{
  "status": "answered",
  "answer": "Under the Remote Work Policy effective January 1, 2026, ... [Source 1 - Page 8]",
  "sources": [
    {
      "documentId": "a0c83ff6-…",
      "documentName": "remote-work-policy-2026.pdf",
      "pageNumber": 8,
      "locationLabel": "Page 8",
      "chunkId": "chunk-…",
      "score": 0.61,
      "content": "Employees are eligible for up to three remote days…"
    }
  ]
}
```

Blocked response:

```json
{
  "status": "blocked",
  "answer": "I could not find enough relevant information in the uploaded documents to answer your question.",
  "sources": []
}
```

Status values: `answered` (grounded), `blocked` (no evidence), `error` (extraction/provider/storage failure).

---

## Limitations & roadmap

**Current limitations**

- Local JSON storage; no relational/vector database.
- Keyword (TF-IDF) retrieval — can miss answers worded very differently from the source.
- Scanned/image-only PDFs depend on OCR quality.
- Page references are page-level (the exact passage is shown in the citation popover).
- Login is a local demo; profiles are stored by email without real authentication.

**Roadmap**

- Semantic search with local embeddings + a vector index.
- Embedded PDF viewer with paragraph-level highlight (currently page-level jump).
- Real multi-user auth, roles, and team invites.
- Conversation history sync to the backend.
- Exportable Q&A reports and a retrieval debug panel.

---

## License

Internal project — see repository owner for usage terms.
