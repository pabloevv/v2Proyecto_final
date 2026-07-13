# Segundo avance del proyecto de IA - OpenLM

**Proyecto:** OpenLM - Portal empresarial de notebooks con respuestas fundamentadas en documentos  
**Fase:** Segundo avance: diseño técnico depurado y prototipo inicial  
**Fecha:** 12 de julio de 2026

---

## 1. Resumen ejecutivo

OpenLM es una solución de inteligencia artificial para consultar documentos internos de una
organización mediante preguntas en lenguaje natural. El sistema permite crear notebooks por área o
proyecto, cargar fuentes documentales y obtener respuestas generadas por IA **cuando el recuperador
encuentra fragmentos candidatos dentro de los documentos cargados**.

El problema identificado no requiere entrenar un modelo desde cero, sino construir un sistema de
**Recuperación Aumentada por Generación (RAG)**. Por ello, la solución combina:

- extracción y preparación de documentos;
- recuperación local de fragmentos relevantes mediante una técnica tipo **TF-IDF**;
- una **compuerta de relevancia** que bloquea preguntas sin coincidencias documentales recuperables;
- generación de respuesta con un modelo de lenguaje preentrenado mediante **NVIDIA NIM**;
- entrega de fuentes, página/sección y pasaje exacto usado como evidencia.

Este segundo avance consolida el diseño técnico y demuestra progreso tangible en el prototipo:
backend funcional, frontend operativo, carga multiformato, procesamiento de documentos, preguntas
con citas y manejo explícito de respuestas bloqueadas cuando no hay chunks candidatos.

---

## 2. Retroalimentación incorporada y refinamiento del diseño

Con respecto al diseño preliminar, el enfoque se depuró en los siguientes puntos:

| Aspecto refinado | Decisión aplicada |
|---|---|
| Evitar respuestas inventadas | Se fortaleció la regla central: si no hay chunks recuperados ni fallback aplicable, el backend devuelve `blocked` y no llama al modelo de IA. |
| Claridad del enfoque de IA | Se definió formalmente como arquitectura RAG, no como entrenamiento supervisado tradicional. |
| Interpretabilidad | Cada respuesta incluye documento, página/sección, score de relevancia y pasaje exacto usado. |
| Viabilidad técnica | Se usó almacenamiento local en `storage/db.json` para simplificar el prototipo sin depender de una base de datos externa. |
| Amplitud de datos | Se amplió la ingesta a PDF, DOCX, XLSX/XLS/CSV, Markdown, TXT, imágenes con OCR y URLs. |
| Confiabilidad del flujo | Se agregaron estados `processing`, `processed`, `error`, y respuestas `answered`, `blocked`, `error`. |
| Experiencia de usuario | El frontend muestra fuentes, estados de procesamiento, citas clicables y apertura del PDF en la página citada cuando el archivo original está almacenado. |

---

## 3. Justificación técnica detallada

### 3.1 Selección de técnicas y algoritmos de IA

La técnica seleccionada es **RAG document-grounded**. Esta arquitectura es adecuada porque el
objetivo del sistema no es predecir una clase ni descubrir patrones ocultos en un dataset, sino
responder preguntas usando conocimiento contenido en documentos específicos.

| Técnica | Uso en OpenLM | Justificación |
|---|---|---|
| Recuperación de información tipo TF-IDF | Buscar chunks relevantes dentro del notebook. | Es rápida, local, interpretable y suficiente para un prototipo basado en documentos cargados por el usuario. |
| Modelo de lenguaje preentrenado | Redactar la respuesta final con contexto recuperado. | Reduce costo de desarrollo frente a entrenar un LLM propio y permite respuestas naturales en español/inglés. |
| Reglas y compuerta de relevancia | Decidir si se llama o no a la IA. | Mejora confiabilidad al bloquear preguntas fuera del contenido de los documentos. |
| OCR | Extraer texto de imágenes. | Permite incluir fuentes no estructuradas como capturas o documentos escaneados. |
| PLN básico | Normalización, tokenización y eliminación de stop words. | Mejora la recuperación lexical y reduce ruido en las consultas. |

No se eligió aprendizaje por refuerzo porque el problema actual no implica un agente que aprenda
por recompensas. Tampoco se eligió visión por computadora avanzada porque las imágenes se usan como
fuente textual mediante OCR, no como objetos visuales a clasificar. Un modelo supervisado clásico
no sería suficiente porque la salida esperada es una respuesta textual fundamentada, no una etiqueta.

### 3.2 Estrategia de adquisición de datos

Los datos se adquieren de forma dirigida por el usuario dentro de cada notebook. Las fuentes
soportadas en el prototipo son:

- archivos PDF;
- documentos DOCX;
- hojas XLSX, XLS y CSV;
- Markdown, MDX y TXT;
- imágenes PNG, JPG, JPEG, WEBP y GIF mediante OCR;
- páginas web o archivos remotos mediante importación por URL.

El backend valida extensión, tipo MIME, tamaño máximo y existencia del proyecto antes de procesar
una fuente. Además, los archivos se almacenan por proyecto para mantener separación lógica de datos:

```text
OpenLM-be/storage/
  db.json
  projects/
    <projectId>/
      uploads/
        <archivo-subido>
```

### 3.3 Limpieza y preparación de datos

La preparación convierte documentos heterogéneos en fragmentos consultables. El flujo implementado
es:

1. validar archivo o URL;
2. extraer texto según el tipo de fuente;
3. normalizar espacios y saltos de línea;
4. crear secciones con metadatos de página, hoja o ubicación;
5. convertir cada sección en un chunk;
6. guardar chunks y metadatos en `storage/db.json`.

Herramientas de extracción usadas:

| Tipo de documento | Librería / método |
|---|---|
| PDF | `pdfjs-dist` mediante `pdf-extractor.ts` |
| DOCX | `mammoth` |
| XLSX/XLS/CSV | `xlsx` |
| Markdown/TXT | lectura directa y normalización |
| Imágenes | `tesseract.js` |
| URLs | `fetch` + `cheerio` |

Cada chunk conserva:

- `documentId`;
- `projectId`;
- contenido textual;
- número de página o sección;
- etiqueta de ubicación;
- índice dentro del documento;
- estimación de tokens.

Esta decisión permite interpretar una respuesta porque el sistema no solo devuelve texto generado,
sino también el pasaje exacto que fue enviado a la IA.

### 3.4 División de datos

En un sistema RAG la división de datos no se hace como en un entrenamiento supervisado
tradicional. Los documentos cargados se dividen en:

- **corpus de recuperación:** chunks disponibles para búsqueda;
- **contexto de inferencia:** subconjunto de chunks seleccionados para una pregunta concreta;
- **conjunto de evaluación:** preguntas etiquetadas manualmente para medir recuperación, bloqueo y
  calidad de respuesta.

Para la fase final se propone construir un conjunto de evaluación con tres tipos de preguntas:

| Tipo de pregunta | Propósito |
|---|---|
| Preguntas con respuesta directa en los documentos | Medir si el sistema recupera el chunk correcto y responde con cita. |
| Preguntas parcialmente respondibles | Medir si el modelo reconoce límites del contexto. |
| Preguntas fuera del dominio del notebook | Medir si la compuerta de relevancia bloquea correctamente. |

### 3.5 Entrenamiento, validación y optimización

OpenLM no entrena pesos de red neuronal. La fase equivalente a entrenamiento es la construcción del
índice de recuperación y la calibración de parámetros del flujo RAG.

Parámetros principales:

| Parámetro | Valor actual por defecto en código | Uso |
|---|---:|---|
| `MIN_RELEVANCE_SCORE` | `0.02` | Umbral inicial para aceptar chunks por score. No es el único criterio porque existe fallback de coincidencias positivas. |
| `MAX_CONTEXT_CHUNKS` | `8` | Cantidad máxima de chunks enviados al modelo. |
| `MAX_QUESTION_LENGTH` | `1000` | Longitud máxima de consulta permitida. |
| `MAX_UPLOAD_SIZE_MB` | `20` | Tamaño máximo por archivo subido. |
| `OCR_LANG` | `eng` | Idioma usado por OCR. Puede ajustarse a `spa` o `eng+spa`. |

**Ajuste importante tras revisar el código actual:** `MIN_RELEVANCE_SCORE` no funciona como un
corte completamente estricto. En `retriever.ts`, el sistema primero intenta devolver chunks que
superan el umbral; si no hay ninguno, devuelve hasta cuatro chunks con score positivo. Además, para
preguntas de resumen existe un fallback que toma los primeros chunks del notebook. Por eso, en el
prototipo actual la compuerta bloquea solo cuando no hay coincidencias positivas ni fallback de
resumen. Esto es útil para evitar bloqueos excesivos, pero debe calibrarse con pruebas porque puede
aumentar falsos positivos.

La optimización se plantea mediante:

- ajuste del umbral de relevancia para reducir falsos positivos y falsos bloqueos;
- evaluación de `Precision@K`, `Recall@K` y `MRR` del recuperador;
- revisión manual de citas para medir exactitud de evidencia;
- pruebas con documentos ruidosos u OCR imperfecto;
- comparación entre preguntas respondibles y no respondibles.

### 3.6 Herramientas, librerías y entorno

| Capa | Tecnología |
|---|---|
| Backend | Node.js, Express, TypeScript |
| Frontend | React, Vite, TypeScript |
| IA generativa | NVIDIA NIM, endpoint compatible con OpenAI Chat Completions |
| Modelo por defecto | `meta/llama-3.1-8b-instruct` |
| Almacenamiento | JSON local (`storage/db.json`) y archivos en disco |
| Extracción documental | `pdfjs-dist`, `mammoth`, `xlsx`, `tesseract.js`, `cheerio` |
| Validación de entrada | rutas Express, `multer`, límites de tamaño y tipo |
| Despliegue local | backend en `localhost:4000`, frontend Vite en `localhost:5173` |

---

## 4. Diseño técnico del sistema

### 4.1 Flujo general del proceso de IA

```mermaid
flowchart TD
    A[Usuario carga fuente] --> B[Validar extension MIME tamano y proyecto]
    B --> C[Guardar archivo o importar URL]
    C --> D[Extraer texto segun tipo]
    D --> E[Normalizar texto]
    E --> F[Crear chunks con pagina/seccion]
    F --> G[Persistir documento y chunks]
    G --> H[Usuario realiza pregunta]
    H --> I[Recuperar chunks del notebook]
    I --> J[Scoring TF-IDF y cobertura]
    J --> K{Hay chunks candidatos?}
    K -- No --> L[Responder blocked sin llamar a IA]
    K -- Si --> M[Construir contexto con chunks sobre umbral o fallback]
    M --> N[Llamar modelo NVIDIA NIM]
    N --> O[Responder con citas y pasajes]
```

### 4.2 Arquitectura ampliada del sistema

```mermaid
flowchart LR
    U[Usuario] --> FE[Frontend React/Vite]
    FE --> API[API Express/TypeScript]

    API --> PR[Projects/Profile Routes]
    API --> DR[Documents Routes]
    API --> AR[Ask Route]

    DR --> EX[Document Extractor]
    EX --> CH[Chunker]
    CH --> ST[Storage JSON + uploads]

    AR --> RET[Retriever TF-IDF]
    RET --> GATE[Relevance Gate]
    GATE -- blocked --> API
    GATE -- context --> ASK[Ask Service]
    ASK --> AI[NVIDIA NIM LLM]
    AI --> ASK
    ASK --> API
    API --> FE
```

### 4.3 Componentes principales

| Componente | Archivo principal | Responsabilidad |
|---|---|---|
| API principal | `OpenLM-be/src/index.ts` | Configurar Express, CORS, rutas y almacenamiento. |
| Gestión de proyectos | `OpenLM-be/src/routes/projects.ts` | Crear, listar, consultar y renombrar notebooks. |
| Gestión documental | `OpenLM-be/src/routes/documents.ts` | Subir archivos, importar URLs, procesar fuentes y eliminar documentos. |
| Extracción | `OpenLM-be/src/services/document-extractor.ts` | Convertir archivos y URLs en texto estructurado por secciones. |
| Chunking | `OpenLM-be/src/services/chunker.ts` | Crear chunks con metadatos de ubicación. |
| Recuperación | `OpenLM-be/src/services/retriever.ts` | Puntuar chunks contra la pregunta mediante TF-IDF y reglas de cobertura. |
| Orquestación IA | `OpenLM-be/src/services/ask-service.ts` | Aplicar compuerta de relevancia, crear prompt, llamar IA y devolver fuentes. |
| Proveedor IA | `OpenLM-be/src/services/ai-provider.ts` | Consumir NVIDIA NIM con formato compatible con OpenAI. |
| Cliente API | `OpenLM-fe/app/src/api/client.ts` | Conectar frontend con backend. |
| Panel de fuentes | `OpenLM-fe/app/src/components/SourcesPanel.tsx` | Carga, importación, estados, renombrado y eliminación de fuentes. |
| Panel de chat | `OpenLM-fe/app/src/components/ChatPanel.tsx` | Preguntas, respuestas, citas, pasajes y apertura de fuentes. |

### 4.4 Secuencia de operación de una pregunta

```mermaid
sequenceDiagram
    participant Usuario
    participant Frontend
    participant Backend
    participant Retriever
    participant LLM as NVIDIA NIM
    participant Storage

    Usuario->>Frontend: Escribe pregunta
    Frontend->>Backend: POST /api/projects/:id/ask
    Backend->>Storage: Cargar chunks del proyecto
    Backend->>Retriever: Puntuar chunks relevantes
    Retriever-->>Backend: Lista ordenada por score
    alt Sin chunks candidatos
        Backend-->>Frontend: status blocked, sin fuentes
    else Con chunks candidatos
        Backend->>Backend: Construir contexto y prompt
        Backend->>LLM: Enviar contexto + pregunta
        LLM-->>Backend: Respuesta generada
        Backend-->>Frontend: status answered + fuentes
    end
    Frontend-->>Usuario: Muestra respuesta, citas y pasajes
```

### 4.5 Roles y permisos de acceso

El prototipo actual maneja perfiles y notebooks, pero todavía no implementa autenticación
empresarial completa. El login visible en frontend es una sesión de demo: guarda el usuario en
`localStorage`, deriva o consulta un nombre por correo y no valida realmente contraseña ni SSO.
Para el diseño final se definen los siguientes roles:

| Rol | Permisos previstos | Estado actual |
|---|---|---|
| Usuario de notebook | Crear notebooks, subir documentos y hacer preguntas. | Parcialmente implementado desde frontend/API. |
| Propietario del notebook | Renombrar notebooks/fuentes y eliminar documentos. | Funcional en prototipo sin control de permisos fuerte. |
| Administrador | Configurar límites, modelos, variables y políticas de acceso. | Pendiente para versión final. |
| Servicio de IA | Solo recibe contexto seleccionado, no documentos completos. | Implementado mediante `ask-service.ts`. |

La separación por `projectId` ya existe en almacenamiento y rutas. La autenticación/autorización
formal queda como mejora necesaria antes de un despliegue empresarial real.

---

## 5. Funcionalidades clave del sistema inteligente

| Funcionalidad | Secuencia de operación | Estado |
|---|---|---|
| Crear notebook | Usuario crea proyecto; backend genera `projectId`; se inicializa almacenamiento. | Implementado |
| Subir documentos | Usuario adjunta archivo; backend valida, guarda, extrae, chunkifica y marca `processed`. | Implementado |
| Importar URL | Usuario ingresa URL; backend descarga o extrae HTML y lo convierte en fuente documental. | Implementado |
| Preguntar sobre documentos | Frontend envía pregunta; backend recupera chunks, aplica compuerta y llama IA si procede. | Implementado |
| Bloquear preguntas sin chunks candidatos | Si no hay chunks recuperados ni fallback de resumen, se responde `blocked` sin usar el LLM. | Implementado parcialmente; falta calibrar el umbral y el fallback positivo. |
| Mostrar citas | La respuesta incluye fuentes con documento, página/sección, score y contenido. | Implementado |
| Abrir fuente original | En archivos almacenados se puede abrir la fuente; en PDFs se agrega salto a página. | Implementado para archivos subidos o descargados; no aplica igual a URLs textuales. |
| Monitorear disponibilidad | Endpoint `/health` devuelve estado, timestamp y uptime. | Implementado |
| Login y perfil | El frontend permite entrar con correo y guardar nombre visible. | Parcial; es demo local sin autenticación real. |
| Historial de chat | Las preguntas recientes se conservan en el cliente. | Parcial; se guarda en `localStorage`, no en backend. |

---

## 6. Configuración de recursos computacionales y almacenamiento

### 6.1 Entorno local de desarrollo

| Recurso | Configuración |
|---|---|
| Backend | Node.js + TypeScript, puerto `4000` por defecto. |
| Frontend | Vite + React, puerto `5173` por defecto. |
| Almacenamiento | Archivos locales y JSON en `OpenLM-be/storage/`. |
| GPU local | No requerida; la inferencia se delega a NVIDIA NIM. |
| Red | Requiere acceso al endpoint de NVIDIA para generar respuestas. |

### 6.2 Variables de configuración

```env
PORT=4000
FRONTEND_URL=http://localhost:5173
NVIDIA_API_KEY=<token>
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL=meta/llama-3.1-8b-instruct
MAX_UPLOAD_SIZE_MB=20
MAX_CONTEXT_CHUNKS=8
MIN_RELEVANCE_SCORE=0.02
MAX_QUESTION_LENGTH=1000
OCR_LANG=eng
```

### 6.3 Consideraciones de almacenamiento

El almacenamiento local es suficiente para el prototipo porque facilita pruebas sin infraestructura
externa. Para producción se recomienda migrar:

- metadatos a PostgreSQL o base documental;
- archivos a almacenamiento tipo S3, Azure Blob o GCS;
- chunks a una base vectorial si se agregan embeddings;
- registros de evaluación a una tabla de observabilidad.

---

## 7. Plan de evaluación del desempeño

### 7.1 Métricas de recuperación

| Métrica | Qué evalúa |
|---|---|
| `Precision@K` | Proporción de chunks recuperados que realmente contienen evidencia. |
| `Recall@K` | Proporción de evidencia relevante que fue recuperada entre los primeros K chunks. |
| `MRR` | Qué tan arriba aparece el primer chunk correcto. |
| Score promedio por pregunta | Nivel de confianza lexical del recuperador. |

### 7.2 Métricas de respuesta generada

| Métrica | Qué evalúa |
|---|---|
| Exactitud factual | Si la respuesta coincide con el contenido de los documentos. |
| Groundedness | Si toda afirmación importante está respaldada por una fuente recuperada. |
| Exactitud de cita | Si la página/sección citada contiene realmente la evidencia. |
| Tasa de alucinación | Porcentaje de respuestas que agregan información no presente en los documentos. |
| Utilidad percibida | Evaluación humana de claridad, completitud y relevancia. |

### 7.3 Métricas de bloqueo y confiabilidad

| Métrica | Objetivo |
|---|---|
| True block rate | Bloquear correctamente preguntas fuera del dominio. |
| False block rate | Medir preguntas válidas que fueron bloqueadas incorrectamente. |
| Error rate | Medir fallos de extracción, almacenamiento o llamada a IA. |
| Latencia promedio | Medir tiempo de carga, recuperación y generación. |
| Uptime | Verificable mediante `/health`. |

### 7.4 Robustez ante datos ruidosos

Se evaluará con:

- documentos con acentos y nombres UTF-8;
- PDFs extensos;
- tablas en Excel/CSV;
- imágenes con OCR imperfecto;
- preguntas con sinónimos o redacción distinta al texto original;
- preguntas maliciosas o prompt injection;
- documentos sin suficiente información.

### 7.5 Dataset de evaluación propuesto

Para la entrega final se recomienda crear una matriz de 30 a 50 preguntas:

| Grupo | Cantidad sugerida | Etiqueta esperada |
|---|---:|---|
| Preguntas respondibles | 15-25 | Documento, página/sección y respuesta esperada. |
| Preguntas parcialmente respondibles | 5-10 | Respuesta limitada o advertencia de insuficiencia. |
| Preguntas fuera del notebook | 10-15 | `blocked`. |

Con este conjunto se puede calcular accuracy de decisión (`answered` vs `blocked`), F1-score para
la clase `blocked`, precisión de citas y métricas de recuperación.

---

## 8. Evidencias preliminares del desarrollo

### 8.1 Código funcional existente

| Evidencia | Ubicación |
|---|---|
| Backend Express + TypeScript | `OpenLM-be/src/index.ts` |
| Endpoint de preguntas | `OpenLM-be/src/routes/ask.ts` |
| Orquestación RAG | `OpenLM-be/src/services/ask-service.ts` |
| Recuperador TF-IDF | `OpenLM-be/src/services/retriever.ts` |
| Extracción documental multiformato | `OpenLM-be/src/services/document-extractor.ts` |
| Chunking | `OpenLM-be/src/services/chunker.ts` |
| Persistencia local | `OpenLM-be/src/services/storage.ts` |
| Cliente frontend | `OpenLM-fe/app/src/api/client.ts` |
| Panel de fuentes | `OpenLM-fe/app/src/components/SourcesPanel.tsx` |
| Panel de chat y citas | `OpenLM-fe/app/src/components/ChatPanel.tsx` |

### 8.2 Endpoints implementados

| Endpoint | Función |
|---|---|
| `GET /health` | Verificar disponibilidad del backend. |
| `GET /api/projects` | Listar notebooks. |
| `POST /api/projects` | Crear notebook. |
| `PUT /api/projects/:projectId` | Renombrar o actualizar notebook. |
| `GET /api/projects/:projectId/documents` | Listar documentos de un notebook. |
| `POST /api/projects/:projectId/documents` | Subir y procesar documento. |
| `POST /api/projects/:projectId/documents/url` | Importar fuente desde URL. |
| `PUT /api/projects/:projectId/documents/:documentId` | Renombrar documento. |
| `DELETE /api/projects/:projectId/documents/:documentId` | Eliminar documento y chunks. |
| `GET /api/projects/:projectId/documents/:documentId/file` | Abrir archivo original. |
| `POST /api/projects/:projectId/ask` | Ejecutar consulta RAG. |
| `GET /api/profile` / `PUT /api/profile` | Leer y guardar perfil básico. |

### 8.3 Resultados preliminares observables en el prototipo

El prototipo ya expone señales técnicas útiles para evaluación inicial:

| Señal | Dónde se observa | Utilidad |
|---|---|---|
| `chunksCreated` | Respuesta de carga/listado de documentos | Verificar que el documento fue procesado. |
| `pageCount` | Registro del documento | Validar cobertura por páginas/secciones. |
| `status: processed/error` | Documento | Medir éxito o fallo de extracción. |
| `score` por fuente | Respuesta de `/ask` | Auditar relevancia de cada chunk usado. |
| `status: answered/blocked/error` | Respuesta de `/ask` | Medir decisión del sistema. |
| `uptime` | `/health` | Observar disponibilidad del backend. |

Estas señales todavía no reemplazan una evaluación cuantitativa completa, pero demuestran que el
prototipo ya produce datos instrumentables para medir precisión, robustez y confiabilidad.

### 8.4 Casos de prueba preliminares

| Caso | Entrada | Resultado esperado |
|---|---|---|
| Notebook sin documentos | Pregunta cualquiera | `blocked`, indicando que primero se deben subir documentos. |
| Documento válido | PDF/DOCX/TXT/CSV/etc. | Documento `processed`, con `pageCount` y `chunksCreated`. |
| Pregunta relacionada | Consulta sobre contenido presente | `answered`, respuesta con fuentes y pasajes. |
| Pregunta fuera del dominio | Consulta no relacionada con documentos | Debe devolver `blocked` si no hay coincidencias positivas; la calibración queda pendiente. |
| Archivo no soportado | Extensión/MIME inválido | Error controlado de validación. |
| Imagen adicional sobre límite | Más de 3 imágenes en notebook | Error controlado por límite de imágenes. |
| Falta API key de IA | Pregunta con evidencia pero sin token | `error` en generación, sin romper backend. |

### 8.5 Revisión del alcance real verificado

Después de comparar este documento con el repositorio, el alcance real queda así:

| Categoría | Lo que realmente existe hoy |
|---|---|
| Implementado | Backend Express, frontend React, notebooks, subida de archivos, importación de URL, extracción multiformato, chunking, recuperación TF-IDF, llamada a NVIDIA NIM, citas con pasaje, apertura de archivos almacenados y endpoint `/health`. |
| Implementado con matiz | La compuerta de relevancia bloquea cuando no hay chunks candidatos, pero el recuperador puede aceptar coincidencias positivas bajo el umbral y fallback de resumen. |
| Parcial | Login/perfil, historial de conversación, roles de usuario, métricas observables y despliegue local. |
| No implementado todavía | Autenticación real, autorización por roles, pruebas automatizadas, dataset de evaluación, cálculo de métricas, observabilidad persistente, CI/CD, almacenamiento productivo y búsqueda semántica con embeddings. |

---

## 9. Interpretabilidad, precisión y confiabilidad

### 9.1 Interpretabilidad

El sistema es interpretable porque la respuesta no se entrega como una caja negra. Cada fuente
incluye:

- nombre del documento;
- número de página o etiqueta de sección;
- ID del chunk;
- score de relevancia;
- pasaje textual exacto enviado al modelo.

Además, el frontend permite abrir el popover del pasaje citado y, en PDFs, abrir el archivo original
en la página correspondiente.

### 9.2 Precisión

La precisión depende de dos capas:

1. **Precisión de recuperación:** que el TF-IDF encuentre los chunks correctos.
2. **Precisión generativa:** que el LLM responda únicamente con el contexto enviado.

La compuerta de relevancia reduce el riesgo de que el modelo use conocimiento general cuando los
documentos no producen chunks candidatos. Sin embargo, el fallback de coincidencias positivas
actual debe evaluarse porque puede permitir respuestas con evidencia débil si el umbral queda muy
bajo.

### 9.3 Confiabilidad

El diseño mejora la confiabilidad mediante:

- validaciones de entrada;
- límite de tamaño de archivo;
- separación de documentos por proyecto;
- estados explícitos de procesamiento;
- control de errores al llamar al proveedor IA;
- endpoint de salud;
- no envío de documentos completos al modelo, solo contexto seleccionado.

---

## 10. Estado actual y próximos pasos

### 10.1 Estado actual

| Área | Estado |
|---|---|
| Diseño RAG | Consolidado |
| Backend API | Implementado |
| Ingesta multiformato | Implementada |
| Recuperación TF-IDF | Implementada |
| Compuerta de relevancia | Parcialmente implementada; requiere calibración del umbral y del fallback positivo |
| Llamada a modelo NVIDIA NIM | Implementada |
| Frontend de notebooks y chat | Implementado |
| Citas y pasajes | Implementados |
| Login/perfil | Parcial; demo local sin autenticación real |
| Historial de conversación | Parcial; persistido solo en `localStorage` |
| Evaluación cuantitativa con dataset etiquetado | Pendiente |
| Pruebas automatizadas | Pendiente |
| Autenticación empresarial completa | Pendiente |
| Observabilidad avanzada | Pendiente |
| Despliegue productivo | Pendiente |

### 10.2 Próximos pasos hacia la entrega final

1. Construir dataset de evaluación con preguntas etiquetadas.
2. Crear script o notebook de evaluación que mida `Precision@K`, `Recall@K`, `MRR`, F1 de bloqueo,
   exactitud de citas y tasa de respuestas sin soporte.
3. Calibrar la compuerta de relevancia: decidir si se mantiene el fallback de coincidencias
   positivas, ajustar `MIN_RELEVANCE_SCORE` y documentar un valor único entre código y README.
4. Agregar pruebas automatizadas para `retriever.ts`, `chunker.ts`, extracción documental y rutas
   principales de API.
5. Registrar de forma persistente pregunta, chunks recuperados, scores, estado (`answered`,
   `blocked`, `error`), latencia y modelo usado.
6. Implementar autenticación real y autorización por roles: usuario, propietario de notebook y
   administrador.
7. Persistir historial de conversación en backend para que no dependa solo de `localStorage`.
8. Endurecer importación por URL con validación de esquemas, límite de tamaño, timeout, bloqueo de
   IPs privadas y manejo de content-type para reducir riesgos de seguridad.
9. Definir almacenamiento productivo para metadatos y archivos: base de datos + storage de objetos.
10. Evaluar embeddings e índice vectorial para preguntas semánticas que no coinciden lexicalmente.
11. Agregar visor PDF embebido con resaltado de pasaje, no solo salto a página.
12. Preparar CI/CD con `npm run build`, pruebas y validación de configuración antes de despliegue.
13. Preparar demostración final con documentos reales, preguntas respondibles, preguntas
   parcialmente respondibles y preguntas bloqueadas.

---

## 11. Conclusión

El segundo avance demuestra que OpenLM ya superó la etapa conceptual y cuenta con un prototipo
funcional de IA document-grounded. La solución aplica un enfoque RAG viable, interpretable y
controlado: recupera evidencia local, bloquea preguntas sin chunks candidatos y usa un modelo
preentrenado para redactar respuestas con citas.

La arquitectura actual es coherente con el problema, técnicamente viable para un prototipo y
suficientemente sólida para avanzar hacia la implementación final. La prioridad restante es
formalizar la evaluación cuantitativa con un conjunto de preguntas etiquetadas, calibrar la
compuerta de relevancia y fortalecer aspectos de entrega final como pruebas automatizadas,
autenticación, monitoreo y persistencia escalable.
