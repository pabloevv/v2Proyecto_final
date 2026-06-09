> Idioma / Language: [Español](#version-en-espanol) | [English](AI_AND_RULES.md) | [README principal](../README.md)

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
