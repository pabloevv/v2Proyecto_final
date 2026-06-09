> Idioma / Language: [Versión en español](#version-en-espanol) | [English version](#english-version)

<a id="version-en-espanol"></a>

# OpenLM — Portal Empresarial de Notebooks

OpenLM es un portal de preguntas y respuestas **fundamentado en documentos** (document-grounded) y
local-first. Los equipos crean **notebooks** por área de negocio, suben sus archivos y hacen
preguntas que se responden **únicamente** con esos archivos — cada respuesta cita la página y el
pasaje exacto del que proviene.

> Regla principal: **Sin evidencia en los documentos, no hay respuesta.**
>
> OpenLM no es un chatbot general. Si los archivos subidos no contienen información relevante
> suficiente, el backend bloquea la petición *antes* de llamar a la IA y devuelve un rechazo
> controlado en lugar de usar conocimiento general.

![Inicio de sesión](OpenLM-fe/screenshots/login.png)

---

## Índice

- [Qué ofrece](#qué-ofrece)
- [La interfaz, sección por sección](#la-interfaz-sección-por-sección)
- [Cómo funciona](#cómo-funciona)
- [Flujo de trabajo con Git (trabajo en equipo)](#flujo-de-trabajo-con-git-trabajo-en-equipo)
- [Stack tecnológico](#stack-tecnológico)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Puesta en marcha](#puesta-en-marcha)
- [Configuración](#configuración)
- [Referencia de la API](#referencia-de-la-api)
- [Limitaciones y hoja de ruta](#limitaciones-y-hoja-de-ruta)

---

## Qué ofrece

- **Notebooks** — espacios de conocimiento aislados, uno por proyecto/departamento.
- **Ingesta multiformato** — PDF, DOCX, XLSX/XLS/CSV, Markdown, TXT, imágenes (OCR) y URLs web.
- **Respuestas fundamentadas con citas** — cada respuesta cita el documento, la página y el pasaje
  exacto; haz clic en una cita para leerla o abrir el PDF en esa página.
- **Compuerta de relevancia (relevance gate)** — se puntúa cada fragmento; las preguntas débiles o
  no relacionadas se bloquean en el backend antes de cualquier llamada a la IA.
- **Rápido** — recuperación TF-IDF local + un modelo pequeño y veloz (NVIDIA NIM `llama-3.1-8b-instruct`).
- **Perfil persistente** — cambia tu nombre visible; se guarda en el servidor, no solo en local.
- **Local-first** — todos los datos viven en `OpenLM-be/storage/`. Sin servidor de base de datos.

---

## La interfaz, sección por sección

La barra lateral izquierda es la navegación principal. Cada elemento es su propia página.

### Dashboard (Panel)

![Dashboard](OpenLM-fe/screenshots/dashboard.png)

Página de aterrizaje tras iniciar sesión. Te saluda, resume cuántos notebooks y documentos tienes,
y muestra cada notebook como una tarjeta con su estado (`Empty` / `Processing` / `Ready` / `Failed`).
Busca, crea un **New notebook** o haz clic en una tarjeta para abrirla.

| Elemento del menú | Ruta | Qué hace |
|---|---|---|
| **Dashboard** | `/dashboard` | Resumen + tarjetas de notebooks + crear/buscar. |
| **All notebooks** | `/notebooks` | Todos los notebooks en una cuadrícula con buscador. |
| **Recent questions** | `/recent` | Todas las preguntas que hiciste en todos los notebooks (más recientes primero); clic para volver a su notebook. |
| **Files** | `/files` | Todos los documentos de todos los notebooks; abrir el archivo o ir a su notebook. |
| **Teams** | `/teams` | Estadísticas del workspace + tu tarjeta de miembro (owner). |
| **Account** (tarjeta de usuario / ⚙) | `/settings` | Edita tu nombre visible (persistido en el backend). |

### Workspace (un notebook)

![Workspace del notebook](OpenLM-fe/screenshots/workspace.png)

Al abrir un notebook la vista se divide en dos paneles:

- **Sources** (izquierda) — arrastra y suelta o haz clic para subir archivos, o usa **Import URL**.
  Cada fuente muestra su número de páginas/secciones, número de fragmentos y estado de
  procesamiento. Pasa el cursor sobre una fuente para **renombrarla** (✎) o **eliminarla** (🗑).
  El título del notebook en la cabecera también se edita haciendo clic.
- **Chat** (derecha) — haz preguntas fundamentadas. Mientras responde muestra un indicador de pasos
  (buscando → encontrando secciones → comprobando evidencia → redactando) y transmite la respuesta.

### Preguntas y citas

En la captura anterior se ve una respuesta fundamentada con el sistema de citas:

- Los marcadores `[Fuente N - Página X]` dentro del texto están **coloreados y son clicables**.
- Debajo de la respuesta, cada fuente es un **chip** de color (`① Documento · Página 8`). Al hacer
  clic en un chip (o en un marcador) se abre un popover con el **pasaje exacto** que usó la IA.
- Si la fuente es un PDF, un botón **Open Page N** abre el archivo en esa página.
- Los pasajes citados se **guardan en caché en el cliente para las últimas 3 preguntas**, así que
  revisar una cita cuesta **cero** llamadas extra a la IA.

Si no se encuentra nada relevante, la respuesta se marca como **No grounded answer** en lugar de
inventar.

### All notebooks

![Todos los notebooks](OpenLM-fe/screenshots/notebooks.png)

---

## Cómo funciona

### Al subir un documento

1. El archivo se recibe (`multipart/form-data`), se valida por extensión/MIME y se guarda en el
   directorio de uploads del proyecto. Los nombres se decodifican a UTF-8 (para que los acentos
   como `título` se conserven).
2. Se extrae el texto según el tipo: **PDF** con `pdfjs-dist`, **DOCX** con `mammoth`, **XLSX/CSV**
   con `xlsx`, **Markdown/TXT** directo, **imágenes** con `tesseract.js` (OCR) y **URLs** con `cheerio`.
3. El texto se normaliza y se divide en **fragmentos (chunks)** con metadatos de página/sección.
4. Los fragmentos se guardan en `storage/db.json`; el documento se marca `processed`.

### Al hacer una pregunta

```text
Pregunta del usuario
      ↓
Cargar los fragmentos de este proyecto
      ↓
Puntuar fragmentos (TF-IDF + bonus por frase/cobertura)   ← local, sin IA
      ↓
¿Suficientes fragmentos sobre MIN_RELEVANCE_SCORE? ──No──→ Devuelve "blocked" (sin llamar a la IA)
      │
     Sí
      ↓
Construir contexto limitado con los mejores fragmentos
      ↓
Llamar al proveedor de IA (responder SOLO con el contexto)
      ↓
Devolver respuesta + fuentes (documento, página, score, pasaje exacto)
```

La compuerta de relevancia es la protección **principal** — el prompt del sistema es solo una
segunda capa. Esto es lo que detiene la inyección de prompts, las fugas de conocimiento general y el
comportamiento de "responder la pregunta obvia de todos modos".

---

## Flujo de trabajo con Git (trabajo en equipo)

Para que varias personas trabajen sin pisarse, el repositorio usa un modelo de ramas sencillo
basado en **main + develop + ramas de trabajo cortas**, integradas mediante Pull Requests.

### Modelo de ramas

| Rama | Propósito | Reglas |
|---|---|---|
| `main` | Código **estable / producción**. | Protegida. **Nunca** se hace commit directo. Solo se actualiza con PR desde `develop` (o `hotfix`). |
| `develop` | Rama de **integración**. Base de todas las features. | No hacer commit directo; entra trabajo solo por PR. |
| `feature/<desc>` | Nueva funcionalidad. | Sale de `develop`, vuelve a `develop`. Corta y enfocada. |
| `fix/<desc>` | Corrección de bug. | Sale de `develop`, vuelve a `develop`. |
| `docs/<desc>` | Documentación. | Sale de `develop`. |
| `refactor/<desc>` | Refactor sin cambio de comportamiento. | Sale de `develop`. |
| `hotfix/<desc>` | Arreglo **urgente** en producción. | Sale de `main`, se mergea a `main` **y** a `develop`. |

> Nombra las ramas en `kebab-case` y descriptivas: `feature/citas-pdf`, `fix/acentos-upload`,
> `docs/readme-espanol`.

### Flujo paso a paso

```bash
# 1. Parte siempre de develop actualizado
git checkout develop
git pull origin develop

# 2. Crea tu rama de trabajo
git checkout -b feature/mi-funcionalidad

# 3. Trabaja y haz commits pequeños y frecuentes
git add .
git commit -m "feat: agrega panel de fuentes con renombrado"

# 4. Sube tu rama
git push -u origin feature/mi-funcionalidad

# 5. Abre un Pull Request hacia develop en GitHub
#    -> al menos 1 revisor, resolver comentarios, CI en verde

# 6. Tras aprobar y mergear, borra la rama
git branch -d feature/mi-funcionalidad
git push origin --delete feature/mi-funcionalidad
```

Cuando `develop` está estable y se quiere publicar, se abre un PR de `develop` → `main`.

### Convención de mensajes de commit

Usamos [Conventional Commits](https://www.conventionalcommits.org/) para un historial legible:

```text
feat:     nueva funcionalidad
fix:      corrección de bug
docs:     documentación
refactor: refactor sin cambio de comportamiento
style:    formato (sin lógica)
test:     pruebas
chore:    tareas varias (deps, config)
```

Ejemplo: `fix: decodifica nombres de archivo a UTF-8 para conservar acentos`.

### Reglas del equipo

1. **No** hacer commit/push directo a `main` ni `develop`.
2. Una rama por tarea; PRs **pequeños** y revisables.
3. Mínimo **1 revisor** por PR antes de mergear.
4. Mantén tu rama al día: `git pull origin develop` y resuelve conflictos **en local**.
5. **Nunca** subas secretos. El `.env` está en `.gitignore` — mantenlo así.
6. Antes de abrir el PR, verifica que compila: `npm run build` en backend y frontend.

### Diagrama

```text
feature/*  fix/*  docs/*
       \     |     /
        \    |    /     (Pull Request + review)
         ▼   ▼   ▼
          develop  ───────(PR cuando es estable)──────▶  main
             ▲                                             │
             └──────────── hotfix/* ───────────────────────┘
                        (urgente: main → develop)
```

---

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Backend | Node.js, Express, TypeScript, `tsx` |
| Frontend | React, TypeScript, Vite, React Router |
| Extracción | `pdfjs-dist`, `mammoth`, `xlsx`, `cheerio`, `tesseract.js` (OCR) |
| Recuperación | Puntuación TF-IDF por palabras clave en memoria (sin base vectorial) |
| Proveedor IA | NVIDIA NIM (compatible con OpenAI), por defecto `meta/llama-3.1-8b-instruct` |
| Persistencia | JSON local (`storage/db.json`) + archivos originales en disco |

---

## Estructura del proyecto

```text
.
├── OpenLM-be/                 # Backend (API Express)
│   ├── src/
│   │   ├── index.ts           # Arranque, CORS, montaje de rutas
│   │   ├── routes/            # health, projects, documents, ask, profile
│   │   └── services/          # storage, document-extractor, chunker,
│   │       │                  #   retriever, ask-service, ai-provider
│   │       └── ...
│   ├── scripts/               # scripts de mantenimiento puntuales
│   ├── storage/               # datos en ejecución (db.json, archivos) — git-ignored
│   └── .env                   # configuración local (NO se commitea)
│
├── OpenLM-fe/
│   ├── screenshots/           # capturas reales de la app (usadas en este README)
│   └── app/                   # Frontend (React + Vite)
│       └── src/
│           ├── pages/         # Login, Dashboard, AllNotebooks, Recent,
│           │                  #   Files, Teams, Account, Workspace
│           ├── components/    # PortalShell, SourcesPanel, ChatPanel, ...
│           ├── api/client.ts  # cliente tipado del backend
│           ├── data/          # helpers de localStorage + agregaciones
│           └── ui/ theme/ context/
│
└── README.md
```

---

## Puesta en marcha

El backend y el frontend corren como **dos procesos**.

### 1. Backend

```bash
cd OpenLM-be
npm install
# crea .env (ver Configuración) — como mínimo define NVIDIA_API_KEY
npm start         # tsx watch → http://localhost:4000
```

Comprobación de salud: <http://localhost:4000/health>

### 2. Frontend

```bash
cd OpenLM-fe/app
npm install
npm run dev          # Vite → http://localhost:5173
```

Abre <http://localhost:5173>, inicia sesión (login de demo — cualquier correo de trabajo) y crea un
notebook.

> **Nota:** `npm run dev` usa `tsx watch`, que recarga los cambios de código en caliente. El `.env`
> solo se lee al arrancar, así que reinicia el backend tras editarlo.

---

## Configuración

Crea `OpenLM-be/.env`:

```env
# Proveedor de IA (NVIDIA NIM — compatible con OpenAI)
NVIDIA_API_KEY=nvapi-xxxxxxxxxxxxxxxxxxxxxxxx
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL=meta/llama-3.1-8b-instruct
AI_PROVIDER=nvidia

# Servidor
PORT=4000
FRONTEND_URL=http://localhost:5173

# Recuperación
MIN_RELEVANCE_SCORE=0.35
MAX_CONTEXT_CHUNKS=8
MAX_CHUNK_SIZE=1200

# Límites
MAX_QUESTION_LENGTH=1000
MAX_UPLOAD_SIZE_MB=20

# Idioma OCR para imágenes (Tesseract). p. ej. eng, spa, eng+spa
OCR_LANG=spa
```

| Variable | Propósito |
|---|---|
| `NVIDIA_API_KEY` | Autenticación de la API de NVIDIA NIM. **Mantenla fuera del control de versiones.** |
| `NVIDIA_MODEL` | Id del modelo. Más pequeño = más rápido (`llama-3.1-8b-instruct` ≈ menos de 1 s; modelos grandes son mucho más lentos). |
| `MIN_RELEVANCE_SCORE` | Umbral que un fragmento debe superar para contar como evidencia. Muy bajo → responde preguntas no relacionadas. |
| `MAX_CONTEXT_CHUNKS` | Cuántos fragmentos se envían al modelo. |
| `MAX_CHUNK_SIZE` | Caracteres aproximados por fragmento. |
| `MAX_QUESTION_LENGTH` | Limita la longitud de la pregunta (mitiga abuso / inyección). |
| `MAX_UPLOAD_SIZE_MB` | Tamaño máximo de subida. |
| `OCR_LANG` | Idioma(s) de Tesseract para OCR de imágenes. |

> ⚠️ **Seguridad:** el `.env` contiene una clave de API real. Asegúrate de que esté en
> `.gitignore` y nunca la subas ni la compartas. Rota la clave si se filtra.

---

## Referencia de la API

```text
GET    /health

GET    /api/projects
POST   /api/projects                                   # crear
GET    /api/projects/:projectId
PUT    /api/projects/:projectId                        # renombrar

GET    /api/projects/:projectId/documents
POST   /api/projects/:projectId/documents             # subir (multipart)
POST   /api/projects/:projectId/documents/url         # importar desde URL
PUT    /api/projects/:projectId/documents/:documentId # renombrar documento
GET    /api/projects/:projectId/documents/:documentId/file   # servir original (PDF #page=N)
DELETE /api/projects/:projectId/documents/:documentId

POST   /api/projects/:projectId/ask

GET    /api/profile?email=...                          # leer nombre visible
PUT    /api/profile                                    # { email, name } upsert
```

### `POST /api/projects/:projectId/ask`

Petición:

```json
{ "question": "¿Qué dice el documento sobre el trabajo remoto?" }
```

Respuesta con respuesta (`answered`):

```json
{
  "status": "answered",
  "answer": "Según la Política de Trabajo Remoto vigente desde el 1 de enero de 2026... [Fuente 1 - Página 8]",
  "sources": [
    {
      "documentId": "a0c83ff6-…",
      "documentName": "politica-trabajo-remoto-2026.pdf",
      "pageNumber": 8,
      "locationLabel": "Página 8",
      "chunkId": "chunk-…",
      "score": 0.61,
      "content": "Los empleados pueden optar a hasta tres días remotos…"
    }
  ]
}
```

Respuesta bloqueada (`blocked`):

```json
{
  "status": "blocked",
  "answer": "No pude encontrar información relevante suficiente en los documentos subidos para responder tu pregunta.",
  "sources": []
}
```

Valores de estado: `answered` (fundamentada), `blocked` (sin evidencia), `error` (fallo de
extracción/proveedor/almacenamiento).

---

## Limitaciones y hoja de ruta

**Limitaciones actuales**

- Almacenamiento JSON local; sin base de datos relacional/vectorial.
- Recuperación por palabras clave (TF-IDF) — puede fallar con preguntas redactadas muy distinto a la fuente.
- Los PDF escaneados/solo imagen dependen de la calidad del OCR.
- Las referencias son a nivel de **página** (el pasaje exacto se muestra en el popover de la cita).
- El login es una demo local; los perfiles se guardan por correo sin autenticación real.

**Hoja de ruta**

- Búsqueda semántica con embeddings locales + índice vectorial.
- Visor de PDF embebido con resaltado a nivel de párrafo (hoy el salto es a nivel de página).
- Autenticación multiusuario real, roles e invitaciones de equipo.
- Sincronización del historial de conversación con el backend.
- Reportes de preguntas/respuestas exportables y panel de depuración de recuperación.

---

## Licencia

Proyecto interno — consulta al propietario del repositorio para los términos de uso.

---

<a id="english-version"></a>

# OpenLM - Enterprise Notebook Portal

> Language: [Spanish version](#version-en-espanol) | [English version](#english-version)

OpenLM is a **document-grounded**, local-first question-and-answer portal. Teams create notebooks by business area, upload files, and ask questions that are answered **only** from those files. Each answer cites the page and exact passage it used.

> Main rule: **No evidence in the documents, no answer.**
>
> OpenLM is not a general chatbot. If the uploaded files do not contain enough relevant information, the backend blocks the request *before* calling the AI provider and returns a controlled rejection instead of using general knowledge.

![Login](OpenLM-fe/screenshots/login.png)

## Contents

- [What It Provides](#what-it-provides)
- [Interface](#interface)
- [How It Works](#how-it-works)
- [Git Workflow](#git-workflow)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [API Reference](#api-reference)
- [Limitations And Roadmap](#limitations-and-roadmap)

## What It Provides

- **Notebooks**: isolated knowledge spaces, one per project or department.
- **Multi-format ingestion**: PDF, DOCX, XLSX/XLS/CSV, Markdown, TXT, images with OCR, and web URLs.
- **Grounded answers with citations**: each answer cites the document, page, and exact passage used.
- **Relevance gate**: weak or unrelated questions are blocked in the backend before any AI call.
- **Fast retrieval**: local TF-IDF retrieval plus NVIDIA NIM `llama-3.1-8b-instruct` by default.
- **Persistent profile**: display name changes are saved on the server.
- **Local-first storage**: runtime data lives in `OpenLM-be/storage/`; there is no database server.

## Interface

The left sidebar is the main navigation. Each item opens its own page.

| Menu item | Route | Purpose |
|---|---|---|
| **Dashboard** | `/dashboard` | Notebook summary, search, cards, and create action. |
| **All notebooks** | `/notebooks` | Full notebook grid with search. |
| **Recent questions** | `/recent` | Recent questions across notebooks. |
| **Files** | `/files` | All documents across notebooks. |
| **Teams** | `/teams` | Workspace statistics and member card. |
| **Account** | `/settings` | Edit the persisted display name. |

In a notebook workspace, the left panel manages sources and the right panel handles grounded chat. Source citations are clickable, and PDF sources can open directly on the referenced page.

## How It Works

### Uploading a document

1. The backend receives the upload as `multipart/form-data`.
2. It validates extension, MIME type, and upload size.
3. It stores the original file in the project upload directory.
4. It extracts text according to file type:
   - PDF: `pdfjs-dist`
   - DOCX: `mammoth`
   - XLSX/CSV: `xlsx`
   - Markdown/TXT: direct text read
   - Images: `tesseract.js` OCR
   - URLs: `cheerio`
5. It normalizes text and creates chunks with page or section metadata.
6. It saves chunks in `storage/db.json`.
7. It marks the document as `processed`.

### Asking a question

```text
User question
      |
      v
Load this project's chunks
      |
      v
Score chunks with local TF-IDF
      |
      v
Enough chunks above MIN_RELEVANCE_SCORE?
      |
      +-- No --> return "blocked" without calling AI
      |
      +-- Yes --> build context from top chunks
                    |
                    v
              call AI provider
                    |
                    v
          return answer + sources
```

The relevance gate is the main protection. The system prompt is a second layer.

## Git Workflow

The repository uses a simple `main` + `develop` + short task branches model.

| Branch | Purpose |
|---|---|
| `main` | Stable production code. |
| `develop` | Integration branch for reviewed work. |
| `feature/<desc>` | New feature work. |
| `fix/<desc>` | Bug fixes. |
| `docs/<desc>` | Documentation changes. |
| `refactor/<desc>` | Refactors without behavior changes. |
| `hotfix/<desc>` | Urgent production fixes. |

Use short branches, small commits, Pull Requests, and at least one reviewer before merging into `develop`.

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | Node.js, Express, TypeScript, `tsx` |
| Frontend | React, TypeScript, Vite, React Router |
| Extraction | `pdfjs-dist`, `mammoth`, `xlsx`, `cheerio`, `tesseract.js` |
| Retrieval | Local keyword-based TF-IDF scoring |
| AI provider | NVIDIA NIM, OpenAI-compatible, default `meta/llama-3.1-8b-instruct` |
| Persistence | Local JSON (`storage/db.json`) + original files on disk |

## Project Structure

```text
.
├── OpenLM-be/                 # Backend API
│   ├── src/
│   │   ├── index.ts           # Startup, CORS, route mounting
│   │   ├── routes/            # health, projects, documents, ask, profile
│   │   └── services/          # storage, extractors, chunking, retrieval, AI provider
│   ├── scripts/
│   ├── storage/               # Runtime data, git-ignored
│   └── .env                   # Local configuration, not committed
│
├── OpenLM-fe/
│   ├── screenshots/
│   └── app/                   # React + Vite frontend
│
└── README.md
```

## Getting Started

The backend and frontend run as two separate processes.

### Backend

```bash
cd OpenLM-be
npm install
# create .env; at minimum set NVIDIA_API_KEY
npm run dev
```

Health check: <http://localhost:4000/health>

### Frontend

```bash
cd OpenLM-fe/app
npm install
npm run dev
```

Open <http://localhost:5173>, sign in with the local demo login, and create a notebook.

## Configuration

Create `OpenLM-be/.env`:

```env
NVIDIA_API_KEY=nvapi-xxxxxxxxxxxxxxxxxxxxxxxx
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL=meta/llama-3.1-8b-instruct
AI_PROVIDER=nvidia

PORT=4000
FRONTEND_URL=http://localhost:5173

MIN_RELEVANCE_SCORE=0.35
MAX_CONTEXT_CHUNKS=8

MAX_QUESTION_LENGTH=1000
MAX_UPLOAD_SIZE_MB=20

OCR_LANG=spa
```

| Variable | Purpose |
|---|---|
| `NVIDIA_API_KEY` | Authenticates requests to NVIDIA NIM. Keep it out of version control. |
| `NVIDIA_MODEL` | Model ID. Smaller models are faster. |
| `MIN_RELEVANCE_SCORE` | Minimum score required for evidence. |
| `MAX_CONTEXT_CHUNKS` | Maximum number of chunks sent to the model. |
| `MAX_QUESTION_LENGTH` | Limits question length. |
| `MAX_UPLOAD_SIZE_MB` | Upload size limit. |
| `OCR_LANG` | Tesseract OCR language, for example `eng`, `spa`, or `eng+spa`. |

## API Reference

```text
GET    /health

GET    /api/projects
POST   /api/projects
GET    /api/projects/:projectId
PUT    /api/projects/:projectId

GET    /api/projects/:projectId/documents
POST   /api/projects/:projectId/documents
POST   /api/projects/:projectId/documents/url
PUT    /api/projects/:projectId/documents/:documentId
GET    /api/projects/:projectId/documents/:documentId/file
DELETE /api/projects/:projectId/documents/:documentId

POST   /api/projects/:projectId/ask

GET    /api/profile?email=...
PUT    /api/profile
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
  "answer": "...",
  "sources": [
    {
      "documentId": "...",
      "documentName": "policy.pdf",
      "pageNumber": 3,
      "locationLabel": "Page 3",
      "chunkId": "...",
      "score": 0.8123,
      "content": "Exact passage used by the model..."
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

Status values: `answered`, `blocked`, and `error`.

## Limitations And Roadmap

Current limitations:

- Local JSON storage; no relational or vector database.
- Keyword-based retrieval can miss semantically similar wording.
- Scanned PDFs and images depend on OCR quality.
- References are page-level, although exact passages are shown in the citation popover.
- Login is a local demo; profiles are stored by email without real authentication.

Roadmap:

- Semantic search with local embeddings and a vector index.
- Embedded PDF viewer with paragraph-level highlighting.
- Real multi-user authentication, roles, and team invitations.
- Backend conversation history synchronization.
- Exportable Q&A reports and retrieval debugging panel.

## License

Internal project. Ask the repository owner for usage terms.
