# OpenLM — Frontend

React + Vite + TypeScript UI for the OpenLM notebook portal. See the
[root README](../../README.md) for the full picture and screenshots.

## Run

```bash
npm install
npm run dev      # Vite → http://localhost:5173
```

Requires the backend running on `http://localhost:4000` (override with `VITE_API_URL`).

| Script | Action |
|---|---|
| `npm run dev` | Vite dev server (HMR). |
| `npm run build` | Type-check + production build. |
| `npm run preview` | Preview the production build. |
| `npm run lint` | ESLint. |

## Layout

```text
src/
  main.tsx · App.tsx        entry + routes
  pages/
    Login.tsx               demo sign-in (loads saved profile name)
    Dashboard.tsx           overview + notebook cards
    AllNotebooks.tsx        /notebooks
    Recent.tsx              /recent  (questions across notebooks)
    Files.tsx               /files   (all documents)
    Teams.tsx               /teams
    Account.tsx             /settings (edit display name)
    Workspace.tsx           a single notebook (Sources + Chat)
  components/
    PortalShell.tsx         sidebar + layout
    SourcesPanel.tsx        upload, list, rename, remove sources
    ChatPanel.tsx           grounded chat + citation chips + page jump
    ...
  api/client.ts             typed backend client
  data/                     localStorage (chat, meta) + cross-notebook aggregations
  ui/ theme/ context/       primitives, tokens, theme/session providers
```

## Notes

- Routes are auth-gated; an unauthenticated visit redirects to `/login`.
- Chat history (with cited passages for the **last 3 answers**) is cached in `localStorage`, so
  reviewing a citation costs no extra AI calls.
- The display name is persisted to the backend (`/api/profile`), not just locally.
