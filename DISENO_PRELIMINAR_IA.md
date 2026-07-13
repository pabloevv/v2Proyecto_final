> Idioma / Language: Español | [README principal](README.md) | [IA y reglas del backend](OpenLM-be/IA_Y_REGLAS.md)

# Diseño preliminar del sistema de IA — OpenLM

Este documento describe el **diseño preliminar** del sistema de inteligencia artificial de
OpenLM, el portal empresarial de notebooks que responde preguntas **fundamentadas únicamente en
los documentos cargados** (document-grounded, local-first).

El objetivo es presentar:

1. Un **esquema inicial del flujo de trabajo** completo: recolección y limpieza de datos,
   preparación, entrenamiento/configuración, validación, despliegue y monitoreo.
2. La **identificación de los recursos clave** y las **posibles fuentes de datos**.
3. La **definición inicial de roles** dentro del equipo de trabajo.

> Nota sobre el enfoque de IA: OpenLM **no entrena un modelo desde cero**. Es un sistema de
> **Recuperación Aumentada por Generación (RAG)** que combina un recuperador local (TF-IDF) con un
> modelo de lenguaje preentrenado servido por NVIDIA NIM (`meta/llama-3.1-8b-instruct`). Por eso,
> en este sistema la fase de "entrenamiento" se reemplaza por **construcción del índice de
> recuperación + configuración y ajuste del prompt y los umbrales**. Donde aplica, se indica el
> equivalente tradicional de Machine Learning para mantener la estructura del flujo pedido.

---

## Índice

- [1. Esquema general del flujo de trabajo](#1-esquema-general-del-flujo-de-trabajo)
- [2. Recolección de datos](#2-recolección-de-datos)
- [3. Limpieza de datos](#3-limpieza-de-datos)
- [4. Preparación de datos (extracción y chunking)](#4-preparación-de-datos-extracción-y-chunking)
- [5. "Entrenamiento" / Construcción del índice y configuración](#5-entrenamiento--construcción-del-índice-y-configuración)
- [6. Consulta del usuario y decisión (relevante → IA / no → niega)](#6-consulta-del-usuario-y-decisión-relevante--ia--no--niega)
- [7. Validación](#7-validación)
- [8. Despliegue](#8-despliegue)
- [9. Monitoreo y mantenimiento](#9-monitoreo-y-mantenimiento)
- [10. Recursos clave](#10-recursos-clave)
- [11. Posibles fuentes de datos](#11-posibles-fuentes-de-datos)
- [12. Roles del equipo de trabajo](#12-roles-del-equipo-de-trabajo)
- [13. Riesgos y mitigaciones preliminares](#13-riesgos-y-mitigaciones-preliminares)

---

## 1. Esquema general del flujo de trabajo

Todo el sistema se entiende como **un solo flujo de trabajo conectado** que va desde las fuentes de
datos hasta la respuesta al usuario, y que se realimenta con el monitoreo. Tiene tres tramos que se
encadenan:

- **Tramo A — Ingesta y preparación:** los datos entran, se limpian, se preparan (chunking) y se
  construye el índice. Resultado: un proyecto/notebook con datos listos (`processed`).
- **Tramo B — Consulta e inferencia:** cuando alguien hace una pregunta sobre un proyecto **con
  datos ya preparados**, el backend decide. **Si la pregunta tiene que ver con los documentos,
  pasa a la IA; si no, la niega** (`blocked`) sin gastar una llamada al modelo.
- **Tramo C — Validación, despliegue y monitoreo:** envuelve a los dos anteriores y los realimenta
  (re-ajuste de umbrales y prompt).

A la derecha de cada etapa se indica el **rol responsable** (ver [sección 12](#12-roles-del-equipo-de-trabajo)).

```text
   FUENTES DE DATOS
   (PDF, DOCX, XLSX, CSV, MD, TXT, imágenes, URLs)
            │
            ▼  ─────────────────────────  TRAMO A: INGESTA Y PREPARACIÓN
   ┌────────────────────┐
   │ 1. Recolección     │  upload / import URL + validación (ext/MIME)      ◀── Usuario de negocio
   └────────┬───────────┘
            ▼
   ┌────────────────────┐
   │ 2. Limpieza        │  normalizar texto, UTF-8, quitar ruido            ◀── Ing. de datos
   └────────┬───────────┘
            ▼
   ┌────────────────────┐
   │ 3. Preparación     │  extracción + chunking + metadatos de página     ◀── Ing. de datos
   └────────┬───────────┘
            ▼
   ┌────────────────────┐
   │ 4. Índice (TF-IDF) │  construir índice + persistir en db.json          ◀── Ing. de IA/backend
   └────────┬───────────┘
            ▼
   [ Proyecto/notebook con datos LISTOS  ·  documento = "processed" ]
            │
            ▼  ─────────────────────────  TRAMO B: CONSULTA E INFERENCIA
   ┌────────────────────┐
   │ Pregunta del       │  el usuario consulta dentro de un proyecto        ◀── Usuario final
   │ usuario            │  que YA tiene datos preparados
   └────────┬───────────┘
            ▼
   ┌────────────────────┐
   │ Recuperar chunks   │  scoring TF-IDF sobre los datos del proyecto      ◀── (automático)
   │ (¿tiene que ver?)  │
   └────────┬───────────┘
            ▼
        ╔═══════════════════════╗
        ║ COMPUERTA DE          ║
        ║ RELEVANCIA            ║   ¿algún chunk supera MIN_RELEVANCE_SCORE?
        ╚══════╤══════════╤═════╝
          NO   │          │   SÍ  (la pregunta SÍ tiene que ver)
   ┌───────────▼───┐      ▼
   │ NIEGA:        │   ┌────────────────────┐
   │ status        │   │ Construir contexto │  solo los mejores chunks
   │ "blocked"     │   └────────┬───────────┘
   │ (NO llama a   │            ▼
   │  la IA)       │   ┌────────────────────┐
   └───────────────┘   │ Llamar a la IA     │  NVIDIA NIM (llama-3.1-8b)
                       └────────┬───────────┘
                                ▼
                       ┌────────────────────────────────┐
                       │ Respuesta + fuentes            │  doc, página, score, pasaje
                       │ status "answered"              │
                       └────────────────────────────────┘
            │
            ▼  ─────────────────────────  TRAMO C: VALIDACIÓN / DESPLIEGUE / MONITOREO
   ┌───────────────────────────────────────────────┐
   │ Validación → Despliegue → Monitoreo            │  logs, /health, métricas      ◀── QA / DevOps
   │      └──────── re-ajuste de umbrales/prompt ───┼──▶ vuelve al Tramo A/B
   └───────────────────────────────────────────────┘
```

> **Idea central que conecta todo:** los datos solo sirven si están preparados (Tramo A); una vez
> preparados, **cada consulta pasa por la compuerta de relevancia** (Tramo B), que es la que decide
> si la pregunta *tiene que ver* con los documentos del proyecto. Si tiene que ver → IA; si no →
> niega. El Tramo C observa ese comportamiento y lo mejora. Las secciones siguientes detallan cada
> bloque.

---

## 2. Recolección de datos

La recolección es **dirigida por el usuario**: cada equipo sube los documentos relevantes a su
notebook. No hay scraping masivo ni datasets públicos; los datos son los **documentos internos** de
cada área de negocio.

| Mecanismo | Descripción | Componente |
|---|---|---|
| Subida de archivos | `multipart/form-data`, uno o varios archivos por notebook. | `routes/documents`, frontend `SourcesPanel` |
| Importación por URL | Se descarga y extrae el contenido de una página web. | `POST /documents/url`, `cheerio` |

**Validaciones en la entrada:**

- Validación por **extensión y tipo MIME** (p. ej. `application/pdf`, `image/png`).
- Límite de tamaño configurable (`MAX_UPLOAD_SIZE_MB`, por defecto 20 MB).
- Decodificación de nombres de archivo a **UTF-8** para conservar acentos (`título`, `políticas`).

**Formatos soportados:** PDF, DOCX, XLSX/XLS/CSV, Markdown, TXT, imágenes (PNG/JPG vía OCR) y URLs.

---

## 3. Limpieza de datos

Antes de poder buscar sobre el texto, se normaliza para reducir ruido y hacer comparable el
contenido de fuentes muy distintas.

Pasos de limpieza:

1. **Decodificación y codificación uniforme** a UTF-8.
2. **Extracción de texto plano** desde cada formato (ver sección 4).
3. **Normalización de texto**: colapso de espacios, saltos de línea y caracteres de control;
   homogeneización de mayúsculas/acentos para el scoring.
4. **Eliminación de stop words** (inglés y español) en el momento de la recuperación: palabras
   comunes como `the`, `and`, `de`, `que`, `para` no aportan evidencia y se descartan.
5. **Manejo de OCR**: en imágenes y PDF escaneados, la calidad del texto depende de Tesseract;
   el idioma se configura con `OCR_LANG` (p. ej. `spa`, `eng`, `eng+spa`).

> La calidad de la limpieza impacta directamente la relevancia: texto sucio o mal extraído baja el
> score de los chunks correctos y puede provocar falsos `blocked`.

---

## 4. Preparación de datos (extracción y chunking)

La preparación convierte cada documento en **fragmentos (chunks)** indexables con metadatos de
ubicación, que son la unidad básica de búsqueda y de citación.

**Extracción por tipo de archivo:**

| Tipo | Herramienta |
|---|---|
| PDF | `pdfjs-dist` |
| DOCX | `mammoth` |
| XLSX / XLS / CSV | `xlsx` |
| Markdown / TXT | lectura directa |
| Imágenes | `tesseract.js` (OCR) |
| URLs | `cheerio` |

**Chunking** (`src/services/chunker.ts`):

- Cada **sección extraída** (p. ej. una página de PDF o una hoja de Excel) se mantiene como un
  chunk independiente.
- Cada chunk guarda: `texto`, `página/sección`, `documentId`, orden dentro del documento y una
  **estimación de tokens** (≈ 4 caracteres por token).
- El tamaño aproximado se controla con `MAX_CHUNK_SIZE` (por defecto ~1200 caracteres).

**Resultado:** los chunks se guardan en `storage/db.json` y el documento se marca como `processed`.
Estos metadatos de página/sección son los que permiten luego mostrar **citas exactas** (`[Fuente N -
Página X]`).

---

## 5. "Entrenamiento" / Construcción del índice y configuración

OpenLM **no entrena pesos de un modelo**. La etapa equivalente al entrenamiento es la
**preparación del recuperador** y la **configuración del comportamiento del modelo preentrenado**.

### 5.1 Construcción del índice de recuperación

- Recuperación **local en memoria, basada en palabras clave (TF-IDF)**; no usa embeddings ni base
  vectorial.
- El recuperador (`src/services/retriever.ts`) normaliza la pregunta, divide en términos, elimina
  stop words, calcula la importancia de cada término y **puntúa cada chunk**.
- El score aumenta cuando: el chunk contiene varios términos de la pregunta, aparece una frase
  exacta, hay buena cobertura de términos, o la pregunta normalizada aparece directamente en el
  texto.

### 5.2 Configuración del modelo generativo

| Parámetro | Valor por defecto | Efecto |
|---|---|---|
| Modelo | `meta/llama-3.1-8b-instruct` | Modelo pequeño y rápido (NVIDIA NIM). |
| `temperature` | `0.4` | Bajo → respuestas más estables y menos creativas. |
| `max_tokens` | `1024` | Longitud máxima de la respuesta. |
| `top_p` | `0.95` | Muestreo restringido. |

### 5.3 Ajuste de umbrales (hiperparámetros del sistema)

| Variable | Por defecto | Rol |
|---|---|---|
| `MIN_RELEVANCE_SCORE` | `0.35` | Umbral mínimo para aceptar un chunk como evidencia. |
| `MAX_CONTEXT_CHUNKS` | `8` | Cuántos chunks se envían al modelo. |
| `MAX_CHUNK_SIZE` | `1200` | Caracteres aprox. por chunk. |
| `MAX_QUESTION_LENGTH` | `1000` | Limita la pregunta (mitiga abuso/inyección). |

> Estos umbrales son el equivalente a los **hiperparámetros**: se ajustan iterativamente observando
> el comportamiento real (secciones 7 y 9). Bajar `MIN_RELEVANCE_SCORE` aumenta respuestas fuera de
> tema; subirlo aumenta falsos `blocked`.

### 5.4 Reglas del prompt (segunda capa)

El **system prompt** (`src/services/ask-service.ts`) ordena al modelo: responder **solo** con el
contexto, no inventar, citar fuentes y responder en el idioma de la pregunta. Es una **segunda capa
de seguridad**; la primera y principal es la compuerta de relevancia.

---

## 6. Consulta del usuario y decisión (relevante → IA / no → niega)

Esta es la etapa que ocurre **una vez que los datos ya están preparados** y un usuario hace una
consulta dentro de un proyecto que tiene `x` documentos cargados. Es el corazón del sistema y la
parte que conecta los datos preparados con la respuesta final.

### 6.1 Qué pasa, paso a paso

1. **El usuario pregunta** dentro de un proyecto/notebook concreto (que ya tiene datos `processed`).
   La pregunta se valida (longitud máxima `MAX_QUESTION_LENGTH`).
2. **El backend carga solo los chunks de ese proyecto** y los puntúa con TF-IDF frente a la
   pregunta (`src/services/retriever.ts`). Aquí se mide, en la práctica, **si la pregunta tiene que
   ver con los documentos**.
3. **Compuerta de relevancia** (`src/services/ask-service.ts`), la decisión clave:
   - **Si SÍ tiene que ver** (al menos un chunk supera `MIN_RELEVANCE_SCORE`) → el backend
     **construye el contexto** con los mejores chunks y **pasa a la IA** (NVIDIA NIM). La IA redacta
     la respuesta **solo** con ese contexto y se devuelve con **fuentes** (documento, página, score,
     pasaje). → `status: "answered"`.
   - **Si NO tiene que ver** (ningún chunk supera el umbral) → el backend **niega la consulta**
     **antes de llamar a la IA** y devuelve `status: "blocked"`. No se gasta ninguna llamada al
     modelo.
4. **Excepción controlada (fallback de resumen):** si la pregunta parece pedir un resumen ("resume
   el documento", "de qué trata"), el backend puede usar los primeros chunks aunque la recuperación
   normal no encuentre coincidencias fuertes.

### 6.2 Diagrama de decisión

```text
   Usuario hace una consulta en un proyecto con X datos preparados
            │
            ▼
   Cargar y puntuar los chunks de ESE proyecto (TF-IDF)
            │
            ▼
   ¿La pregunta tiene que ver?  (¿algún chunk > MIN_RELEVANCE_SCORE?)
        │                                   │
        │ NO                                │ SÍ
        ▼                                   ▼
   NIEGA la consulta                  PASA a la IA
   status: "blocked"                  (construir contexto → NVIDIA NIM)
   (no llama a la IA)                        │
                                            ▼
                                   Respuesta + fuentes
                                   status: "answered"
```

### 6.3 Estados de respuesta

| Estado | Cuándo ocurre |
|---|---|
| `answered` | La pregunta tenía que ver con los documentos; se llamó a la IA y se respondió con fuentes. |
| `blocked` | No había evidencia suficiente; el backend negó la consulta sin llamar a la IA. |
| `error` | Falló la extracción, el proveedor de IA o el procesamiento. |

> Esta separación —**el backend decide primero, la IA solo redacta después**— es lo que evita
> respuestas inventadas, fugas de conocimiento general y prompt injection. Detalle ampliado en
> [IA y reglas del backend](OpenLM-be/IA_Y_REGLAS.md).

---

## 7. Validación

La validación combina comprobaciones técnicas y de calidad de respuesta.

**Validación de la canalización (pipeline):**

- Cada documento subido pasa a estado `processed` o `failed`; un fallo de extracción es observable.
- El endpoint `GET /health` confirma que el backend está vivo.
- `npm run build` en backend y frontend debe pasar antes de abrir un PR.

**Validación del comportamiento de IA** (criterios de aceptación):

| Caso de prueba | Resultado esperado |
|---|---|
| Pregunta con evidencia clara | `status: "answered"` + fuentes con página y pasaje. |
| Pregunta no relacionada / sin documentos | `status: "blocked"` (sin llamar al modelo). |
| Pregunta de resumen ("resume el documento") | Fallback de resumen usa los primeros chunks. |
| Intento simple de prompt injection | Bloqueado por la compuerta de relevancia. |
| Fallo del proveedor de IA | `status: "error"` controlado. |

**Métricas de calidad sugeridas** para iterar sobre los umbrales:

- **Tasa de respuestas fundamentadas** vs. `blocked` vs. `error`.
- **Falsos `blocked`** (había evidencia pero se bloqueó) y **falsos `answered`** (respondió fuera de
  evidencia).
- **Precisión de las citas** (la página citada contiene realmente la afirmación).
- **Latencia** por pregunta (recuperación + llamada al modelo).

---

## 8. Despliegue

El sistema corre como **dos procesos** independientes, **local-first** (sin servidor de base de
datos).

| Componente | Tecnología | Puerto |
|---|---|---|
| Backend | Node.js + Express + TypeScript (`tsx watch`) | `4000` |
| Frontend | React + Vite + React Router | `5173` |
| Persistencia | JSON local (`storage/db.json`) + archivos originales en disco | — |
| Proveedor IA | NVIDIA NIM (endpoint compatible con OpenAI) | externo |

**Pasos de puesta en marcha (resumen):**

```bash
# Backend
cd OpenLM-be && npm install && npm start      # http://localhost:4000

# Frontend
cd OpenLM-fe/app && npm install && npm run dev # http://localhost:5173
```

**Configuración sensible:** la `NVIDIA_API_KEY` y demás variables viven en `OpenLM-be/.env`, que está
en `.gitignore`. **Nunca** se commitea; si se filtra, se rota.

---

## 9. Monitoreo y mantenimiento

| Aspecto | Cómo se observa | Acción de mantenimiento |
|---|---|---|
| Salud del servicio | `GET /health` | Reinicio / alertas. |
| Estado de ingesta | estado `processed` / `failed` por documento | Reprocesar fuentes fallidas. |
| Calidad de respuestas | distribución `answered` / `blocked` / `error` | Reajustar `MIN_RELEVANCE_SCORE`. |
| Errores del proveedor IA | respuestas `error`, logs | Reintentos / cambio de modelo. |
| Latencia | tiempo por pregunta | Reducir `MAX_CONTEXT_CHUNKS` / modelo más pequeño. |
| Costos/uso del modelo | nº de llamadas a NVIDIA NIM | La compuerta de relevancia ya evita llamadas innecesarias. |

**Ciclo de mejora continua:** revisar métricas → ajustar umbrales/prompt → re-validar (sección 7) →
desplegar. La compuerta de relevancia, al bloquear *antes* de llamar al modelo, también reduce
costos y exposición a prompt injection.

---

## 10. Recursos clave

**Recursos técnicos / software:**

- **Runtime:** Node.js, TypeScript, `tsx`.
- **Backend:** Express.
- **Frontend:** React, Vite, React Router.
- **Extracción:** `pdfjs-dist`, `mammoth`, `xlsx`, `cheerio`, `tesseract.js`.
- **Recuperación:** scoring TF-IDF propio en memoria (sin base vectorial).
- **Modelo de IA:** NVIDIA NIM — `meta/llama-3.1-8b-instruct` (compatible con OpenAI).
- **Persistencia:** JSON local (`storage/db.json`) + archivos en disco.

**Recursos externos / dependencias:**

- **Clave de API de NVIDIA NIM** (`NVIDIA_API_KEY`) — recurso crítico y secreto.
- Conectividad a `https://integrate.api.nvidia.com/v1`.

**Recursos humanos (roles):** el equipo de desarrollo trabaja bajo flujo Git con `main` + `develop` +
ramas cortas y PRs con al menos 1 revisor; los usuarios de negocio aportan y mantienen los documentos
de cada notebook. El detalle de quién hace qué está en la
[sección 12](#12-roles-del-equipo-de-trabajo).

**Archivos clave del sistema:**

| Archivo | Función |
|---|---|
| `src/routes/ask.ts` | Recibe preguntas y valida entrada. |
| `src/services/ask-service.ts` | Orquesta recuperación, reglas, prompt y respuesta. |
| `src/services/retriever.ts` | Busca y puntúa chunks (TF-IDF local). |
| `src/services/ai-provider.ts` | Llama a NVIDIA NIM. |
| `src/services/chunker.ts` | Convierte secciones en chunks. |
| `src/services/document-extractor.ts` | Extrae texto de PDF, DOCX, Excel, imágenes y URLs. |

---

## 11. Posibles fuentes de datos

OpenLM se alimenta de **documentos internos por área de negocio**, no de datasets públicos. Fuentes
previstas:

| Fuente | Ejemplos | Formato típico |
|---|---|---|
| Políticas y normativa interna | políticas de RR. HH., trabajo remoto, seguridad | PDF, DOCX |
| Documentación de producto/proyecto | especificaciones, manuales, guías | PDF, Markdown, DOCX |
| Datos tabulares | reportes, presupuestos, inventarios | XLSX, XLS, CSV |
| Notas y minutas | actas de reunión, apuntes | TXT, Markdown |
| Material escaneado | contratos firmados, formularios | imágenes (OCR) |
| Contenido web interno/externo | páginas de intranet, documentación pública | URL (HTML) |

**Consideraciones sobre las fuentes:**

- Los datos son **sensibles y privados**; por eso el diseño es local-first y la IA solo recibe los
  chunks relevantes, nunca los documentos completos.
- La cobertura del notebook determina qué se puede responder: **sin documento relevante, no hay
  respuesta** (`blocked`).
- La calidad de fuentes escaneadas depende del OCR.

---

## 12. Roles del equipo de trabajo

Definición inicial de roles. Cada integrante es responsable de uno o varios tramos del flujo de la
[sección 1](#1-esquema-general-del-flujo-de-trabajo), de modo que **todo el flujo queda cubierto de
extremo a extremo**. Los roles son orientativos y pueden rotar; todos trabajan bajo el mismo flujo
Git (`main` + `develop` + ramas cortas + PRs con revisión).

| Integrante | Rol principal | Responsabilidad en el flujo |
|---|---|---|
| **Devany De lemos Ajú** | Ingeniería de datos | Tramo A: limpieza y preparación (extracción + chunking), calidad del texto y OCR. |
| **Felipe Guillen Muñoz** | Backend / IA | Tramo A y B: índice TF-IDF (`retriever`), compuerta de relevancia y orquestación (`ask-service`). |
| **Marijesus Herrera Nuñez** | Frontend / UX | Interfaz: subida de fuentes, panel de chat, presentación de respuestas y citas. |
| **Daniel Jimenez Coto** | Integración de IA | Tramo B: proveedor de IA (`ai-provider`/NVIDIA NIM), prompt y parámetros del modelo. |
| **Pablo Valenciano Vargas** | QA / Validación | Tramo C: casos de prueba, métricas de calidad (`answered`/`blocked`/`error`) y criterios de aceptación. |
| **Ze Vargas Sandi** | DevOps / Monitoreo | Tramo C: despliegue (backend+frontend), `.env`/secretos, `/health`, logs y re-ajuste de umbrales. |

> **Cómo se conecta:** Devany prepara los datos → Felipe los indexa y construye la compuerta →
> Daniel conecta la IA cuando la consulta es relevante → Marijesus muestra el resultado al usuario →
> Pablo valida que el comportamiento sea correcto → Ze despliega y monitorea, y el monitoreo
> realimenta a todos. Así el flujo se cierra en un solo ciclo.

### Roles funcionales del sistema (no del equipo)

Además de los roles del equipo, dentro del producto existen actores:

- **Usuario de negocio (owner del notebook):** crea notebooks y sube/mantiene los documentos.
- **Usuario final (consultante):** hace preguntas y revisa respuestas y citas.

---

## 13. Riesgos y mitigaciones preliminares

| Riesgo | Mitigación en el diseño |
|---|---|
| Respuestas inventadas / alucinaciones | Compuerta de relevancia + system prompt restrictivo. |
| Prompt injection | Bloqueo *antes* de llamar al modelo + límite de longitud de pregunta. |
| Fuga de la API key | `.env` en `.gitignore`; rotación si se filtra. |
| Preguntas redactadas distinto a la fuente | Limitación conocida de TF-IDF; hoja de ruta: embeddings + base vectorial. |
| PDF escaneados de baja calidad | `OCR_LANG` configurable; revisión manual de fuentes `failed`. |
| Latencia/costo del modelo | Modelo pequeño, contexto limitado y gate que evita llamadas inútiles. |

---

> **Resumen:** OpenLM es un sistema RAG document-grounded y todo encaja en **un solo flujo
> conectado**: **recolección → limpieza → preparación (extracción + chunking) → construcción del
> índice → consulta del usuario → decisión (si la pregunta tiene que ver con los documentos, pasa a
> la IA; si no, la niega) → validación → despliegue → monitoreo**, que realimenta el ajuste. Cada
> tramo tiene un **rol responsable** del equipo, de modo que el ciclo se cierra de extremo a extremo.
> La "inteligencia" no está en entrenar un modelo, sino en **recuperar evidencia local de calidad** y
> **bloquear cuando no la hay**, dejando que el modelo preentrenado solo redacte sobre ese contexto
> con citas verificables.
