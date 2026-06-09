> Idioma / Language: [Español](#version-en-espanol) | [English](#english-version)

<a id="version-en-espanol"></a>

# OpenLM - IA y reglas del backend

Este documento explica como funciona la parte de inteligencia artificial de OpenLM y cuales son las reglas que hacen que el sistema responda solo con base en los documentos cargados.

## Idea principal

OpenLM no funciona como un chatbot general. Funciona como un asistente fundamentado en documentos.

La regla principal es:

> Si no hay evidencia suficiente en los documentos del notebook, no se debe responder usando conocimiento general.

Por eso el backend intenta encontrar primero fragmentos relevantes dentro de los documentos. Solo si encuentra evidencia llama al proveedor de IA.

## Flujo general de una pregunta

Cuando el usuario hace una pregunta, el backend sigue este flujo:

```text
Pregunta del usuario
      |
      v
Cargar chunks del proyecto
      |
      v
Buscar chunks relevantes con TF-IDF local
      |
      v
Aplicar compuerta de relevancia
      |
      +-- Sin evidencia --> status: "blocked"
      |
      +-- Con evidencia --> construir contexto
                              |
                              v
                        llamar a NVIDIA NIM
                              |
                              v
                    devolver respuesta + fuentes
```

La logica principal esta en:

- `src/services/ask-service.ts`
- `src/services/retriever.ts`
- `src/services/ai-provider.ts`

## Recuperacion de informacion

OpenLM usa una recuperacion local basada en palabras clave, parecida a TF-IDF. No usa embeddings ni base vectorial.

El archivo encargado es `src/services/retriever.ts`.

La recuperacion hace lo siguiente:

1. Normaliza la pregunta.
2. Divide el texto en terminos.
3. Elimina palabras comunes en ingles y espanol.
4. Calcula importancia de cada termino en los chunks.
5. Puntua cada chunk.
6. Ordena los chunks por relevancia.
7. Devuelve solo los mejores chunks.

El score sube cuando:

- el chunk contiene varios terminos de la pregunta;
- aparece una frase exacta;
- hay buena cobertura de los terminos;
- la pregunta normalizada aparece directamente dentro del texto.

## Compuerta de relevancia

La compuerta de relevancia es la regla mas importante del sistema.

Variable relacionada:

```env
MIN_RELEVANCE_SCORE=0.35
```

Si ningun chunk supera el umbral, el backend devuelve:

```json
{
  "status": "blocked",
  "answer": "I could not find enough relevant information in the uploaded documents to answer your question. Please try rephrasing your question or upload more relevant documents.",
  "sources": []
}
```

En ese caso no se llama al modelo de IA.

Esto protege contra:

- respuestas inventadas;
- uso de conocimiento general;
- preguntas fuera del contenido del notebook;
- intentos simples de prompt injection;
- respuestas sin evidencia.

## Fallback para resumen

Hay una excepcion controlada para preguntas de resumen.

Si la pregunta parece pedir un resumen, por ejemplo:

- "resume el documento";
- "de que trata";
- "de que nos habla";
- "summary";
- "overview";

entonces el backend puede tomar los primeros chunks del notebook aunque la recuperacion normal no haya encontrado coincidencias fuertes.

Esto permite responder preguntas generales sobre el documento sin bloquear demasiado rapido.

La logica esta en:

```ts
isSummaryQuery(question)
getSummaryFallbackChunks(...)
```

## Construccion del contexto

Cuando hay chunks relevantes, el backend construye un contexto asi:

```text
[Source 1 - Page 2]
Texto del chunk encontrado...

---

[Source 2 - Page 5]
Otro fragmento relevante...
```

Ese contexto es lo unico que se envia al modelo junto con la pregunta del usuario.

El modelo no recibe todos los documentos completos. Solo recibe los fragmentos que el backend selecciono como relevantes.

## Reglas del prompt

El prompt del sistema esta en `src/services/ask-service.ts`.

Las reglas actuales son:

```text
You are a helpful document assistant. You answer questions ONLY based on the provided document context.

RULES:
1. Only use information from the provided context to answer questions
2. If the context doesn't contain enough information to fully answer the question, say so clearly
3. Reference which source(s) you used when answering
4. Be concise but thorough
5. Do NOT make up information that is not in the context
6. Answer in the same language as the question
```

Estas reglas son una segunda capa de seguridad. La primera capa sigue siendo la compuerta de relevancia.

## Proveedor de IA

El proveedor esta en `src/services/ai-provider.ts`.

OpenLM llama a NVIDIA NIM usando un endpoint compatible con OpenAI:

```text
POST /chat/completions
```

Variables principales:

```env
NVIDIA_API_KEY=...
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL=meta/llama-3.1-8b-instruct
```

Parametros usados por defecto:

```ts
temperature: 0.4
max_tokens: 1024
top_p: 0.95
stream: false
enable_thinking: false
```

La temperatura baja ayuda a que las respuestas sean mas estables y menos creativas.

## Fuentes y citas

Cada respuesta incluye una lista de fuentes.

Cada fuente contiene:

- `documentId`
- `documentName`
- `pageNumber`
- `locationLabel`
- `chunkId`
- `score`
- `content`

El campo `content` es importante porque guarda el texto exacto que se le paso a la IA. El frontend lo usa para mostrar el pasaje citado sin hacer otra llamada al modelo.

## Estados posibles

El endpoint `POST /api/projects/:projectId/ask` puede devolver tres estados:

```ts
status: "answered" | "blocked" | "error"
```

### answered

Se encontro evidencia, se llamo al modelo y se genero respuesta.

### blocked

No habia documentos o no se encontro evidencia suficiente. No necesariamente es un error; es el comportamiento esperado para evitar respuestas inventadas.

### error

Hubo un problema al llamar al proveedor de IA o procesar la pregunta.

## Reglas importantes para mantener el comportamiento actual

Para que OpenLM siga funcionando como asistente fundamentado en documentos:

1. No llamar al modelo antes de pasar por recuperacion y compuerta de relevancia.
2. No enviar documentos completos si solo se necesitan chunks relevantes.
3. Mantener fuentes en la respuesta.
4. Mantener el prompt limitado a responder con contexto.
5. No bajar demasiado `MIN_RELEVANCE_SCORE`, porque aumentaria respuestas fuera de tema.
6. No quitar el estado `blocked`, porque es parte central del diseno.
7. No confiar solo en el prompt; la proteccion real esta antes de llamar a la IA.

## Archivos clave

| Archivo | Funcion |
|---|---|
| `src/routes/ask.ts` | Recibe preguntas y valida entrada. |
| `src/services/ask-service.ts` | Orquesta recuperacion, reglas, prompt y respuesta. |
| `src/services/retriever.ts` | Busca chunks relevantes con scoring local. |
| `src/services/ai-provider.ts` | Llama a NVIDIA NIM. |
| `src/services/chunker.ts` | Convierte secciones extraidas en chunks. |
| `src/services/document-extractor.ts` | Extrae texto de PDFs, DOCX, Excel, imagenes y URLs. |

## Definiciones tecnicas

Formato usado: `Termino. (s. f.). Definicion dentro de OpenLM.`

**Chunk. (s. f.).** Fragmento de texto extraido de un documento y guardado como unidad independiente de busqueda. En OpenLM, un chunk contiene texto, pagina o seccion, ID del documento, orden dentro del documento y una estimacion de tokens. La IA no recibe el documento completo; recibe los chunks que el backend considera relevantes.

**Chunking. (s. f.).** Proceso de convertir el texto extraido de un documento en chunks. En este proyecto, el archivo `src/services/chunker.ts` mantiene cada seccion extraida como un chunk. Por ejemplo, una pagina de PDF o una hoja de Excel puede convertirse en un chunk.

**Contexto. (s. f.).** Conjunto de chunks seleccionados que se envian al modelo junto con la pregunta del usuario. El contexto limita de donde puede salir la respuesta. Si algo no esta en el contexto, el modelo deberia decir que no hay informacion suficiente.

**Fuente. (s. f.).** Referencia que indica de que documento, pagina o seccion salio un chunk usado para responder. En la respuesta del backend aparece dentro del arreglo `sources`.

**Grounded answer. (s. f.).** Respuesta fundamentada en evidencia concreta de los documentos. En OpenLM, una respuesta se considera fundamentada cuando fue generada usando chunks recuperados del notebook y se devuelve con fuentes.

**Relevance gate. (s. f.).** Compuerta de relevancia. Es la regla que decide si hay evidencia suficiente antes de llamar al modelo. Si no hay chunks con score aceptable, el backend devuelve `status: "blocked"` y no hace llamada al proveedor de IA.

**Score. (s. f.).** Valor numerico que representa que tan relevante parece un chunk frente a la pregunta. Mientras mas alto sea el score, mas probable es que ese chunk sea usado como contexto.

**Threshold. (s. f.).** Umbral minimo requerido para aceptar un chunk como evidencia. En OpenLM se configura con `MIN_RELEVANCE_SCORE`. Si el score queda por debajo del threshold, el chunk puede ser descartado.

**TF-IDF. (s. f.).** Metodo de recuperacion por palabras clave. Mide la importancia de un termino tomando en cuenta cuantas veces aparece en un chunk y que tan comun o raro es en el conjunto de chunks. OpenLM usa una version simple de esta idea en `src/services/retriever.ts`.

**Term frequency. (s. f.).** Frecuencia de termino. Es la cantidad de veces que una palabra aparece dentro de un chunk. En general, si una palabra de la pregunta aparece varias veces en un chunk, ese chunk puede ganar relevancia.

**Inverse document frequency. (s. f.).** Frecuencia inversa de documento. Da mas peso a palabras poco comunes y menos peso a palabras que aparecen en muchos chunks. Ayuda a evitar que terminos demasiado generales dominen la busqueda.

**Stop words. (s. f.).** Palabras comunes que se eliminan porque aportan poca informacion para buscar evidencia. Ejemplos: "the", "and", "de", "que", "para". OpenLM tiene stop words en ingles y espanol.

**Retriever. (s. f.).** Componente que busca y ordena chunks relevantes para una pregunta. En OpenLM esta implementado en `src/services/retriever.ts`.

**Fallback de resumen. (s. f.).** Excepcion controlada para preguntas generales como "resume el documento" o "de que trata". Si la pregunta parece ser de resumen, el backend puede usar los primeros chunks del notebook aunque la busqueda normal no tenga coincidencias fuertes.

**Prompt. (s. f.).** Instruccion enviada al modelo. En OpenLM el prompt incluye reglas estrictas para responder solo con el contexto y citar fuentes.

**System prompt. (s. f.).** Mensaje de mayor prioridad que define el comportamiento esperado del modelo. En este proyecto le ordena responder solo con el contexto, no inventar y usar el mismo idioma de la pregunta.

**User prompt. (s. f.).** Mensaje que contiene el contexto recuperado y la pregunta del usuario. Es el contenido especifico de cada consulta.

**Token. (s. f.).** Unidad aproximada de texto que procesa el modelo. Puede ser una palabra, parte de una palabra o signos. OpenLM estima tokens en `src/services/chunker.ts` usando una regla simple: aproximadamente 4 caracteres por token.

**Temperature. (s. f.).** Parametro que controla variacion o creatividad en la respuesta del modelo. En OpenLM se usa `temperature: 0.4`, un valor bajo para respuestas mas estables.

**Top_p. (s. f.).** Parametro de muestreo que limita el conjunto de posibles palabras que el modelo puede elegir. OpenLM usa `top_p: 0.95`.

**OCR. (s. f.).** Reconocimiento optico de caracteres. Sirve para extraer texto de imagenes. OpenLM lo hace con `tesseract.js` y el idioma se configura con `OCR_LANG`.

**MIME type. (s. f.).** Tipo tecnico que describe el formato de un archivo, por ejemplo `application/pdf` o `image/png`. OpenLM lo usa junto con la extension para validar archivos subidos.

**Endpoint. (s. f.).** Ruta HTTP expuesta por el backend. Por ejemplo, `POST /api/projects/:projectId/ask` es el endpoint para hacer preguntas.

**Payload. (s. f.).** Datos enviados en una peticion o respuesta HTTP. Por ejemplo, el payload de una pregunta es `{ "question": "..." }`.

**NVIDIA NIM. (s. f.).** Servicio externo usado por OpenLM para generar respuestas. El backend le envia mensajes en formato compatible con OpenAI Chat Completions.

**OpenAI-compatible. (s. f.).** Forma de decir que el endpoint acepta una estructura parecida a la API de OpenAI, especialmente `messages`, `model`, `temperature` y `max_tokens`.

**Embedding. (s. f.).** Representacion numerica de un texto usada comunmente para busqueda semantica. OpenLM actualmente no usa embeddings; usa recuperacion local basada en palabras clave.

**Base vectorial. (s. f.).** Base de datos especializada para buscar embeddings por similitud. OpenLM actualmente no usa base vectorial; guarda datos en `storage/db.json`.

## Resumen corto

La IA de OpenLM no decide que documentos usar. El backend primero selecciona evidencia localmente. Despues la IA solo redacta una respuesta usando ese contexto. Esta separacion es lo que permite que OpenLM responda con fuentes y bloquee preguntas sin evidencia.

---

<a id="english-version"></a>

# OpenLM - AI and Backend Rules

This document explains how OpenLM's AI flow works and which backend rules make the system answer only from uploaded documents.

## Main Idea

OpenLM is not a general-purpose chatbot. It works as a document-grounded assistant.

The main rule is:

> If there is not enough evidence in the notebook documents, the system should not answer from general knowledge.

For that reason, the backend first tries to find relevant passages inside the uploaded documents. It calls the AI provider only when it finds evidence.

## General Question Flow

When the user asks a question, the backend follows this flow:

```text
User question
      |
      v
Load project chunks
      |
      v
Find relevant chunks with local TF-IDF
      |
      v
Apply relevance gate
      |
      +-- No evidence --> status: "blocked"
      |
      +-- Evidence found --> build context
                              |
                              v
                        call NVIDIA NIM
                              |
                              v
                    return answer + sources
```

The main logic is located in:

- `src/services/ask-service.ts`
- `src/services/retriever.ts`
- `src/services/ai-provider.ts`

## Information Retrieval

OpenLM uses local keyword-based retrieval, similar to TF-IDF. It does not use embeddings or a vector database.

The responsible file is `src/services/retriever.ts`.

The retrieval flow does the following:

1. Normalizes the question.
2. Splits the text into terms.
3. Removes common English and Spanish words.
4. Calculates each term's importance across chunks.
5. Scores each chunk.
6. Sorts chunks by relevance.
7. Returns only the best chunks.

The score increases when:

- the chunk contains several question terms;
- an exact phrase appears;
- there is good term coverage;
- the normalized question appears directly inside the text.

## Relevance Gate

The relevance gate is the most important rule in the system.

Related variable:

```env
MIN_RELEVANCE_SCORE=0.35
```

If no chunk passes the threshold, the backend returns:

```json
{
  "status": "blocked",
  "answer": "I could not find enough relevant information in the uploaded documents to answer your question. Please try rephrasing your question or upload more relevant documents.",
  "sources": []
}
```

In that case, the AI model is not called.

This protects against:

- fabricated answers;
- use of general knowledge;
- questions outside the notebook content;
- simple prompt injection attempts;
- answers without evidence.

## Summary Fallback

There is a controlled exception for summary questions.

If the question appears to request a summary, for example:

- "summarize the document";
- "what is this about";
- "overview";
- "summary";
- "de que trata";

then the backend can use the first notebook chunks even if normal retrieval did not find strong lexical matches.

This allows the system to answer broad questions about a document without blocking too aggressively.

The logic is:

```ts
isSummaryQuery(question)
getSummaryFallbackChunks(...)
```

## Context Construction

When relevant chunks exist, the backend builds context like this:

```text
[Source 1 - Page 2]
Text from the selected chunk...

---

[Source 2 - Page 5]
Another relevant passage...
```

That context is the only document content sent to the model along with the user's question.

The model does not receive all complete documents. It only receives the passages selected by the backend.

## Prompt Rules

The system prompt is in `src/services/ask-service.ts`.

The current rules are:

```text
You are a helpful document assistant. You answer questions ONLY based on the provided document context.

RULES:
1. Only use information from the provided context to answer questions
2. If the context doesn't contain enough information to fully answer the question, say so clearly
3. Reference which source(s) you used when answering
4. Be concise but thorough
5. Do NOT make up information that is not in the context
6. Answer in the same language as the question
```

These rules are a second security layer. The first layer is still the relevance gate.

## AI Provider

The provider code is in `src/services/ai-provider.ts`.

OpenLM calls NVIDIA NIM through an OpenAI-compatible endpoint:

```text
POST /chat/completions
```

Main variables:

```env
NVIDIA_API_KEY=...
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL=meta/llama-3.1-8b-instruct
```

Default parameters:

```ts
temperature: 0.4
max_tokens: 1024
top_p: 0.95
stream: false
enable_thinking: false
```

The low temperature helps keep answers stable and less creative.

## Sources and Citations

Each answer includes a list of sources.

Each source contains:

- `documentId`
- `documentName`
- `pageNumber`
- `locationLabel`
- `chunkId`
- `score`
- `content`

The `content` field matters because it stores the exact passage that was given to the AI. The frontend uses it to show the cited passage without making another model call.

## Possible States

The endpoint `POST /api/projects/:projectId/ask` can return three states:

```ts
status: "answered" | "blocked" | "error"
```

### answered

Evidence was found, the model was called, and an answer was generated.

### blocked

There were no documents, or not enough evidence was found. This is not necessarily an error; it is expected behavior to avoid fabricated answers.

### error

There was a problem calling the AI provider or processing the question.

## Rules Required To Preserve Current Behavior

To keep OpenLM working as a document-grounded assistant:

1. Do not call the model before retrieval and the relevance gate.
2. Do not send complete documents when only relevant chunks are needed.
3. Keep sources in the response.
4. Keep the prompt limited to answering from context.
5. Do not lower `MIN_RELEVANCE_SCORE` too much, because that increases off-topic answers.
6. Do not remove the `blocked` state, because it is central to the design.
7. Do not rely only on the prompt; the real protection happens before calling the AI.

## Key Files

| File | Purpose |
|---|---|
| `src/routes/ask.ts` | Receives questions and validates input. |
| `src/services/ask-service.ts` | Orchestrates retrieval, rules, prompt, and response. |
| `src/services/retriever.ts` | Finds relevant chunks with local scoring. |
| `src/services/ai-provider.ts` | Calls NVIDIA NIM. |
| `src/services/chunker.ts` | Converts extracted sections into chunks. |
| `src/services/document-extractor.ts` | Extracts text from PDFs, DOCX, Excel files, images, and URLs. |

## Technical Definitions

Format used: `Term. (n.d.). Definition within OpenLM.`

**Chunk. (n.d.).** A text fragment extracted from a document and stored as an independent search unit. In OpenLM, a chunk includes text, page or section, document ID, order inside the document, and an estimated token count. The AI does not receive the complete document; it receives the chunks the backend considers relevant.

**Chunking. (n.d.).** The process of converting extracted document text into chunks. In this project, `src/services/chunker.ts` keeps each extracted section as one chunk. For example, a PDF page or an Excel sheet can become a chunk.

**Context. (n.d.).** The set of selected chunks sent to the model together with the user's question. Context limits where the answer can come from. If something is not in the context, the model should say there is not enough information.

**Source. (n.d.).** A reference that indicates which document, page, or section produced a chunk used for the answer. In the backend response, sources appear inside the `sources` array.

**Grounded answer. (n.d.).** An answer based on concrete evidence from the documents. In OpenLM, an answer is considered grounded when it was generated from retrieved notebook chunks and returned with sources.

**Relevance gate. (n.d.).** The rule that decides whether there is enough evidence before calling the model. If there are no chunks with an acceptable score, the backend returns `status: "blocked"` and does not call the AI provider.

**Score. (n.d.).** A numeric value representing how relevant a chunk appears to be for the question. The higher the score, the more likely the chunk is to be used as context.

**Threshold. (n.d.).** The minimum value required to accept a chunk as evidence. In OpenLM, this is configured with `MIN_RELEVANCE_SCORE`. If the score is below the threshold, the chunk can be discarded.

**TF-IDF. (n.d.).** A keyword retrieval method. It measures term importance by considering how often a term appears in a chunk and how common or rare it is across the chunk set. OpenLM uses a simple version of this idea in `src/services/retriever.ts`.

**Term frequency. (n.d.).** The number of times a word appears inside a chunk. In general, if a word from the question appears several times in a chunk, that chunk can gain relevance.

**Inverse document frequency. (n.d.).** A value that gives more weight to uncommon words and less weight to words that appear in many chunks. It helps prevent overly general terms from dominating retrieval.

**Stop words. (n.d.).** Common words removed because they add little value for evidence search. Examples: "the", "and", "de", "que", "para". OpenLM includes English and Spanish stop words.

**Retriever. (n.d.).** The component that searches and ranks relevant chunks for a question. In OpenLM, it is implemented in `src/services/retriever.ts`.

**Summary fallback. (n.d.).** A controlled exception for broad questions like "summarize the document" or "what is this about". If the question looks like a summary request, the backend can use the first notebook chunks even when normal retrieval does not find strong matches.

**Prompt. (n.d.).** An instruction sent to the model. In OpenLM, the prompt includes strict rules for answering only from context and citing sources.

**System prompt. (n.d.).** The higher-priority message that defines the expected model behavior. In this project, it tells the model to answer only from context, avoid fabrication, and use the same language as the question.

**User prompt. (n.d.).** The message that contains the retrieved context and the user's question. It is the query-specific content for each request.

**Token. (n.d.).** An approximate unit of text processed by the model. It can be a word, part of a word, or punctuation. OpenLM estimates tokens in `src/services/chunker.ts` with a simple rule: around 4 characters per token.

**Temperature. (n.d.).** A parameter that controls variation or creativity in the model response. OpenLM uses `temperature: 0.4`, a low value for more stable answers.

**Top_p. (n.d.).** A sampling parameter that limits the set of possible words the model can choose from. OpenLM uses `top_p: 0.95`.

**OCR. (n.d.).** Optical character recognition. It extracts text from images. OpenLM does this with `tesseract.js`, and the language is configured with `OCR_LANG`.

**MIME type. (n.d.).** A technical type that describes a file format, for example `application/pdf` or `image/png`. OpenLM uses it together with the extension to validate uploaded files.

**Endpoint. (n.d.).** An HTTP route exposed by the backend. For example, `POST /api/projects/:projectId/ask` is the endpoint for questions.

**Payload. (n.d.).** Data sent in an HTTP request or response. For example, the question payload is `{ "question": "..." }`.

**NVIDIA NIM. (n.d.).** The external service used by OpenLM to generate answers. The backend sends messages to it using an OpenAI Chat Completions-compatible format.

**OpenAI-compatible. (n.d.).** A way to say that an endpoint accepts a structure similar to the OpenAI API, especially `messages`, `model`, `temperature`, and `max_tokens`.

**Embedding. (n.d.).** A numeric representation of text commonly used for semantic search. OpenLM currently does not use embeddings; it uses local keyword-based retrieval.

**Vector database. (n.d.).** A database specialized in searching embeddings by similarity. OpenLM currently does not use a vector database; it stores data in `storage/db.json`.

## Short Summary

OpenLM's AI does not decide which documents to use. The backend first selects evidence locally. Then the AI only drafts an answer using that context. This separation is what lets OpenLM answer with sources and block questions without evidence.
