> Language / Idioma: [English version](README.en.md) | [Version en espanol](README.md)

# OpenLM - Enterprise Notebook Portal

OpenLM is a **document-grounded**, local-first question-and-answer portal. Teams create
**notebooks** by business area, upload their files, and ask questions that are answered
**only** with those files. Each answer cites the page and the exact passage it came from.

> Main rule: **No evidence in the documents, no answer.**
>
> OpenLM is not a general chatbot. If the uploaded files do not contain enough relevant
> information, the backend blocks the request *before* calling the AI provider and returns
> a controlled rejection instead of using general knowledge.

![Login](OpenLM-fe/screenshots/login.png)

---

## Table Of Contents

- [What It Offers](#what-it-offers)
- [The Interface, Section By Section](#the-interface-section-by-section)
- [How It Works](#how-it-works)
- [AI And Backend Rules](OpenLM-be/AI_AND_RULES.md)
- [Git Workflow For Team Work](#git-workflow-for-team-work)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [API Reference](#api-reference)
- [Limitations And Roadmap](#limitations-and-roadmap)

---

## What It Offers

- **Notebooks** - isolated knowledge spaces, one per project or department.
- **Multi-format ingestion** - PDF, DOCX, XLSX/XLS/CSV, Markdown, TXT, images with OCR, and web URLs.
- **Grounded answers with citations** - each answer cites the document, page, and exact passage; click a citation to read it or open the PDF on that page.
- **Relevance gate** - each fragment is scored; weak or unrelated questions are blocked in the backend before any AI call.
- **Fast** - local TF-IDF retrieval plus a small, fast model through NVIDIA NIM (`llama-3.1-8b-instruct`).
- **Persistent profile** - change your display name; it is stored on the server, not only in local state.
- **Local-first** - all data lives in `OpenLM-be/storage/`. There is no database server.

---

## The Interface, Section By Section

The left sidebar is the main navigation. Each item is its own page.

### Dashboard

![Dashboard](OpenLM-fe/screenshots/dashboard.png)

Landing page after login. It greets you, summarizes how many notebooks and documents you have,
and shows each notebook as a card with its status (`Empty` / `Processing` / `Ready` / `Failed`).
Search, create a **New notebook**, or click a card to open it.

| Menu item | Route | What it does |
|---|---|---|
| **Dashboard** | `/dashboard` | Summary + notebook cards + create/search. |
| **All notebooks** | `/notebooks` | All notebooks in a grid with search. |
| **Recent questions** | `/recent` | Every question you asked across all notebooks, newest first; click to return to its notebook. |
| **Files** | `/files` | All documents across all notebooks; open the file or go to its notebook. |
| **Teams** | `/teams` | Workspace statistics + your member card (owner). |
| **Account** (user card / settings) | `/settings` | Edit your display name, persisted in the backend. |

### Workspace

![Notebook workspace](OpenLM-fe/screenshots/workspace.png)

When you open a notebook, the view is split into two panels:

- **Sources** (left) - drag and drop or click to upload files, or use **Import URL**.
  Each source shows its number of pages/sections, number of fragments, and processing status.
  Hover over a source to **rename** it or **delete** it. The notebook title in the header is also
  editable by clicking it.
- **Chat** (right) - ask grounded questions. While answering, it shows a step indicator
  (searching -> finding sections -> checking evidence -> drafting) and streams the response.

### Questions And Citations

The previous screenshot shows a grounded answer with the citation system:

- The `[Source N - Page X]` markers inside the text are **colored and clickable**.
- Below the answer, each source is a colored **chip** (`1 Document - Page 8`). Clicking a chip
  or marker opens a popover with the **exact passage** the AI used.
- If the source is a PDF, an **Open Page N** button opens the file on that page.
- Cited passages are **cached client-side for the last 3 questions**, so checking a citation costs
  **zero** extra AI calls.

If nothing relevant is found, the answer is marked as **No grounded answer** instead of being
invented.

### All Notebooks

![All notebooks](OpenLM-fe/screenshots/notebooks.png)

---

## How It Works

### When Uploading A Document

1. The file is received as `multipart/form-data`, validated by extension/MIME, and stored in the
   project's upload directory. File names are decoded as UTF-8 so accents such as `titulo` are
   preserved.
2. Text is extracted according to type: **PDF** with `pdfjs-dist`, **DOCX** with `mammoth`,
   **XLSX/CSV** with `xlsx`, **Markdown/TXT** directly, **images** with `tesseract.js` (OCR), and
   **URLs** with `cheerio`.
3. The text is normalized and split into **fragments (chunks)** with page/section metadata.
4. The fragments are saved in `storage/db.json`; the document is marked as `processed`.

### When Asking A Question

```text
User question
      |
      v
Load this project's fragments
      |
      v
Score fragments (TF-IDF + phrase/coverage bonuses)   <- local, no AI
      |
      v
Enough fragments above MIN_RELEVANCE_SCORE? --No--> Return "blocked" (without calling AI)
      |
     Yes
      |
      v
Build limited context with the best fragments
      |
      v
Call the AI provider (answer ONLY with the context)
      |
      v
Return answer + sources (document, page, score, exact passage)
```

The relevance gate is the **main** protection. The system prompt is only a second layer. This is
what stops prompt injection, general-knowledge leakage, and the behavior of "answering the obvious
question anyway."

For a detailed explanation of the AI flow, prompt rules, relevance gate, and technical definitions,
see [AI and backend rules](OpenLM-be/AI_AND_RULES.md).

---

## Git Workflow For Team Work

To let multiple people work without overwriting each other, the repository uses a simple branch
model based on **main + develop + short work branches**, integrated through Pull Requests.

### Branch Model

| Branch | Purpose | Rules |
|---|---|---|
| `main` | **Stable / production** code. | Protected. **Never** commit directly. Updated only through PRs from `develop` or `hotfix`. |
| `develop` | **Integration** branch. Base for all features. | Do not commit directly; work enters only through PRs. |
| `feature/<desc>` | New functionality. | Branches from `develop`, returns to `develop`. Short and focused. |
| `fix/<desc>` | Bug fix. | Branches from `develop`, returns to `develop`. |
| `docs/<desc>` | Documentation. | Branches from `develop`. |
| `refactor/<desc>` | Refactor without behavior changes. | Branches from `develop`. |
| `hotfix/<desc>` | **Urgent** production fix. | Branches from `main`, merges into `main` **and** `develop`. |

> Use descriptive `kebab-case` branch names: `feature/pdf-citations`, `fix/upload-accents`,
> `docs/english-readme`.

### Step-By-Step Flow

```bash
# 1. Always start from updated develop
git checkout develop
git pull origin develop

# 2. Create your work branch
git checkout -b feature/my-feature

# 3. Work and make small, frequent commits
git add .
git commit -m "feat: add sources panel with rename"

# 4. Push your branch
git push -u origin feature/my-feature

# 5. Open a Pull Request into develop on GitHub
#    -> at least 1 reviewer, resolved comments, green CI

# 6. After approval and merge, delete the branch
git branch -d feature/my-feature
git push origin --delete feature/my-feature
```

When `develop` is stable and ready to publish, open a PR from `develop` to `main`.

### Commit Message Convention

We use [Conventional Commits](https://www.conventionalcommits.org/) for a readable history:

```text
feat:     new functionality
fix:      bug fix
docs:     documentation
refactor: refactor without behavior changes
style:    formatting (no logic)
test:     tests
chore:    miscellaneous tasks (deps, config)
```

Example: `fix: decode upload filenames as UTF-8 to preserve accents`.

### Team Rules

1. **Do not** commit/push directly to `main` or `develop`.
2. One branch per task; PRs should be **small** and reviewable.
3. At least **1 reviewer** before merging a PR.
4. Keep your branch up to date: `git pull origin develop` and resolve conflicts **locally**.
5. **Never** upload secrets. `.env` is in `.gitignore`; keep it that way.
6. Before opening a PR, verify that it builds: `npm run build` in backend and frontend.

### Diagram

```text
feature/*  fix/*  docs/*
       \     |     /
        \    |    /     (Pull Request + review)
         v   v   v
          develop  --------(PR when stable)-------->  main
             ^                                       |
             +------------ hotfix/* -----------------+
                        (urgent: main -> develop)
```

---

## Technology Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express, TypeScript, `tsx` |
| Frontend | React, TypeScript, Vite, React Router |
| Extraction | `pdfjs-dist`, `mammoth`, `xlsx`, `cheerio`, `tesseract.js` (OCR) |
| Retrieval | In-memory keyword TF-IDF scoring (no vector database) |
| AI provider | NVIDIA NIM (OpenAI-compatible), default `meta/llama-3.1-8b-instruct` |
| Persistence | Local JSON (`storage/db.json`) + original files on disk |

---

## Project Structure

```text
.
|-- OpenLM-be/                 # Backend (Express API)
|   |-- src/
|   |   |-- index.ts           # Startup, CORS, route mounting
|   |   |-- routes/            # health, projects, documents, ask, profile
|   |   `-- services/          # storage, document-extractor, chunker,
|   |       |                  #   retriever, ask-service, ai-provider
|   |       `-- ...
|   |-- scripts/               # one-off maintenance scripts
|   |-- storage/               # runtime data (db.json, files) - git-ignored
|   `-- .env                   # local configuration (DO NOT commit)
|
|-- OpenLM-fe/
|   |-- screenshots/           # real app screenshots used in this README
|   `-- app/                   # Frontend (React + Vite)
|       `-- src/
|           |-- pages/         # Login, Dashboard, AllNotebooks, Recent,
|           |                  #   Files, Teams, Account, Workspace
|           |-- components/    # PortalShell, SourcesPanel, ChatPanel, ...
|           |-- api/client.ts  # typed backend client
|           |-- data/          # localStorage helpers + aggregations
|           `-- ui/ theme/ context/
|
`-- README.md
```

---

## Getting Started

The backend and frontend run as **two separate processes**.

### 1. Backend

```bash
cd OpenLM-be
npm install
# create .env (see Configuration) - at minimum define NVIDIA_API_KEY
npm start         # tsx watch -> http://localhost:4000
```

Health check: <http://localhost:4000/health>

### 2. Frontend

```bash
cd OpenLM-fe/app
npm install
npm run dev          # Vite -> http://localhost:5173
```

Open <http://localhost:5173>, sign in with the demo login (any work email), and create a notebook.

> **Note:** `npm run dev` uses `tsx watch`, which hot-reloads code changes. The `.env` file is read
> only at startup, so restart the backend after editing it.

---

## Configuration

Create `OpenLM-be/.env`:

```env
# AI provider (NVIDIA NIM - OpenAI-compatible)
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

# OCR language for images (Tesseract), e.g. eng, spa, eng+spa
OCR_LANG=spa
```

| Variable | Purpose |
|---|---|
| `NVIDIA_API_KEY` | Authentication for the NVIDIA NIM API. **Keep it out of version control.** |
| `NVIDIA_MODEL` | Model ID. Smaller means faster (`llama-3.1-8b-instruct` is usually fast; larger models are much slower). |
| `MIN_RELEVANCE_SCORE` | Threshold a fragment must pass to count as evidence. Too low -> answers unrelated questions. |
| `MAX_CONTEXT_CHUNKS` | How many fragments are sent to the model. |
| `MAX_CHUNK_SIZE` | Approximate characters per fragment. |
| `MAX_QUESTION_LENGTH` | Limits question length (mitigates abuse / injection). |
| `MAX_UPLOAD_SIZE_MB` | Maximum upload size. |
| `OCR_LANG` | Tesseract OCR language(s) for images. |

> **Security:** `.env` contains a real API key. Make sure it stays in `.gitignore`, and never upload
> or share it. Rotate the key if it leaks.

---

## API Reference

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

Answered response (`answered`):

```json
{
  "status": "answered",
  "answer": "According to the Remote Work Policy effective January 1, 2026... [Source 1 - Page 8]",
  "sources": [
    {
      "documentId": "a0c83ff6-...",
      "documentName": "remote-work-policy-2026.pdf",
      "pageNumber": 8,
      "locationLabel": "Page 8",
      "chunkId": "chunk-...",
      "score": 0.61,
      "content": "Employees may be eligible for up to three remote days..."
    }
  ]
}
```

Blocked response (`blocked`):

```json
{
  "status": "blocked",
  "answer": "I could not find enough relevant information in the uploaded documents to answer your question.",
  "sources": []
}
```

Status values: `answered` (grounded), `blocked` (no evidence), `error` (extraction/provider/storage failure).

---

## Limitations And Roadmap

**Current limitations**

- Local JSON storage; no relational/vector database.
- Keyword-based retrieval (TF-IDF) can fail when questions are worded very differently from the source.
- Scanned/image-only PDFs depend on OCR quality.
- References are **page-level** (the exact passage is shown in the citation popover).
- Login is a local demo; profiles are stored by email without real authentication.

**Roadmap**

- Semantic search with local embeddings + vector index.
- Embedded PDF viewer with paragraph-level highlighting (today the jump is page-level).
- Real multi-user authentication, roles, and team invitations.
- Conversation history synchronization with the backend.
- Exportable Q&A reports and a retrieval debugging panel.

---

## License

Internal project - ask the repository owner for usage terms.
