# OpenLM — Backend

Express + TypeScript API for the OpenLM notebook portal. Handles document ingestion, local
retrieval, the relevance gate, and AI calls. See the [root README](../README.md) for the full
picture.

## Run

```bash
npm install
# create .env (see root README → Configuration); set NVIDIA_API_KEY at minimum
npm run dev      # tsx watch → http://localhost:4000
```

| Script | Action |
|---|---|
| `npm run dev` | Start with `tsx watch` (hot reload). |
| `npm start` | Start once with `tsx` (no watch). |
| `npm run build` | Type-check / compile with `tsc`. |

> `.env` is read only at startup — restart after editing it.

## Layout

```text
src/
  index.ts                  App bootstrap, CORS, route mounting
  routes/
    health.ts
    projects.ts             list/create/get/rename projects
    documents.ts            upload, URL import, rename, serve file, delete
    ask.ts                  question endpoint
    profile.ts              display-name read/upsert
  services/
    storage.ts              db.json read/write + file path resolution
    document-extractor.ts   PDF/DOCX/XLSX/MD/TXT/image(OCR)/URL → text
    chunker.ts              text → chunks with page metadata
    retriever.ts            TF-IDF scoring + summary fallback
    ask-service.ts          orchestration + relevance gate + sources
    ai-provider.ts          NVIDIA NIM (OpenAI-compatible) client
storage/                    runtime data (db.json, uploaded files) — git-ignored
scripts/                    one-off maintenance scripts
```

## Notes

- **Storage** is local JSON (`storage/db.json`) plus original files on disk. No DB server.
- **Relevance gate**: the AI provider is *not* called unless retrieved chunks pass
  `MIN_RELEVANCE_SCORE`. This is the primary protection against off-topic answers and prompt
  injection — the system prompt is only a second layer.
- **Uploads** are stored per project under `storage/projects/<id>/uploads/`; the file route also
  resolves the legacy global `storage/uploads/` location.
