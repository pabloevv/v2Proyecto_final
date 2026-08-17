from pathlib import Path
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Cm, Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/Documentacion_Final_OpenLM_Arial12.docx"
BLUE, ACCENT, LIGHT = "17365D", "2F75B5", "EAF2F8"
doc = Document()


def shade(cell, color):
    prop = cell._tc.get_or_add_tcPr()
    node = OxmlElement("w:shd")
    node.set(qn("w:fill"), color)
    prop.append(node)


def h(text, level=1):
    # La jerarquía visual se expresa únicamente mediante la numeración.
    # Los títulos principales numerados se presentan en mayúscula sostenida.
    if level == 1 and text[:1].isdigit():
        text = text.upper()
    doc.add_heading(text, level=level)


def p(text=""):
    paragraph = doc.add_paragraph(text)
    paragraph.paragraph_format.space_after = Pt(6)
    paragraph.paragraph_format.line_spacing = 1.15
    return paragraph


def tbl(headers, rows, widths=None):
    table = doc.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, value in enumerate(headers):
        cell = table.rows[0].cells[i]
        cell.text = value
        shade(cell, BLUE)
        for run in cell.paragraphs[0].runs:
            run.bold = True
            run.font.color.rgb = RGBColor(255, 255, 255)
            run.font.size = Pt(9)
    for number, row in enumerate(rows):
        cells = table.add_row().cells
        for i, value in enumerate(row):
            cells[i].text = str(value)
            if number % 2:
                shade(cells[i], "F2F2F2")
            for run in cells[i].paragraphs[0].runs:
                run.font.size = Pt(8.5)
    if widths:
        for row in table.rows:
            for i, width in enumerate(widths):
                row.cells[i].width = Cm(width)
    doc.add_paragraph()
    return table


def bullets(items, numbered=False):
    style = "List Number" if numbered else "List Bullet"
    for item in items:
        doc.add_paragraph(item, style=style)


def code(text):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.left_indent = Cm(0.6)
    paragraph.paragraph_format.right_indent = Cm(0.6)
    run = paragraph.add_run(text)
    run.font.name = "Consolas"
    run.font.size = Pt(8.5)
    node = OxmlElement("w:shd")
    node.set(qn("w:fill"), LIGHT)
    paragraph._p.get_or_add_pPr().append(node)


def pic(path, caption):
    image_path = ROOT / path
    if image_path.exists():
        paragraph = doc.add_paragraph()
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        paragraph.add_run().add_picture(str(image_path), width=Inches(6.2))
        paragraph = doc.add_paragraph(caption)
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        paragraph.style = "Caption"


def page():
    doc.add_page_break()

section = doc.sections[0]
section.top_margin = Cm(2.2)
section.bottom_margin = Cm(2)
section.left_margin = Cm(2.5)
section.right_margin = Cm(2.5)
doc.styles["Normal"].font.name = "Aptos"
doc.styles["Normal"].font.size = Pt(10.5)
doc.styles["Title"].font.name = "Aptos Display"
doc.styles["Title"].font.size = Pt(30)
doc.styles["Title"].font.color.rgb = RGBColor.from_string(BLUE)
for name, size, color in [
    ("Heading 1", 18, BLUE),
    ("Heading 2", 14, ACCENT),
    ("Heading 3", 11, BLUE),
]:
    style = doc.styles[name]
    style.font.name = "Aptos Display"
    style.font.size = Pt(size)
    style.font.bold = True
    style.font.color.rgb = RGBColor.from_string(color)

section.header.paragraphs[0].text = "OpenLM  |  Documentación técnica final"
footer = section.footer.paragraphs[0]
footer.alignment = WD_ALIGN_PARAGRAPH.RIGHT
footer.add_run("Página ")
page_field = OxmlElement("w:fldSimple")
page_field.set(qn("w:instr"), "PAGE")
footer._p.append(page_field)

# Portada
x = doc.add_paragraph()
x.alignment = WD_ALIGN_PARAGRAPH.CENTER
x.paragraph_format.space_before = Pt(55)
r = x.add_run("UNIVERSIDAD LATINOAMERICANA DE CIENCIA Y TECNOLOGÍA")
r.bold = True
r.font.size = Pt(14)
r.font.color.rgb = RGBColor.from_string(BLUE)
x = doc.add_paragraph("OpenLM", style="Title")
x.alignment = WD_ALIGN_PARAGRAPH.CENTER
x = doc.add_paragraph(
    "Portal empresarial de notebooks con inteligencia artificial fundamentada en documentos"
)
x.alignment = WD_ALIGN_PARAGRAPH.CENTER
for r in x.runs:
    r.bold = True
    r.font.size = Pt(17)
x = doc.add_paragraph("DOCUMENTACIÓN TÉCNICA FINAL")
x.alignment = WD_ALIGN_PARAGRAPH.CENTER
for r in x.runs:
    r.bold = True
    r.font.size = Pt(16)
    r.font.color.rgb = RGBColor.from_string(ACCENT)
tbl(
    ["Datos académicos", "Información"],
    [
        ("Curso", "Inteligencia Artificial"),
        ("Docente", "Lic. Jairo Rodríguez Pérez"),
        ("Periodo", "2CO26"),
        ("Fecha", "7 de agosto de 2026"),
    ],
    [5, 10],
)
x = doc.add_paragraph("Integrantes")
x.alignment = WD_ALIGN_PARAGRAPH.CENTER
x.runs[0].bold = True
for member in [
    "Ze Mauri Vargas Sandí",
    "Marijesús Herrera Núñez",
    "Daniel Jiménez Coto",
    "Felipe Guillén Muñoz",
    "Devany De Lemos Ajú",
    "Pablo Valenciano Vargas",
]:
    x = doc.add_paragraph(member)
    x.alignment = WD_ALIGN_PARAGRAPH.CENTER

page()
h("Control del documento")
tbl(
    ["Campo", "Información"],
    [
        ("Versión", "1.0 — entrega final"),
        ("Proyecto", "OpenLM"),
        ("Tipo de solución", "Sistema RAG híbrido fundamentado en documentos"),
        ("Fuentes de elaboración", "Segundo_Avance_OpenLM.pdf, documentación y código fuente"),
        ("Alcance", "Descripción consolidada del funcionamiento técnico de la solución"),
    ],
    [4.5, 10.5],
)
h("Tabla de contenido")
x = doc.add_paragraph()
toc = OxmlElement("w:fldSimple")
toc.set(qn("w:instr"), 'TOC \\o "1-3" \\h \\z \\u')
x._p.append(toc)
p("En Microsoft Word, seleccione la tabla de contenido y utilice “Actualizar campo”.")

page()
h("1. Resumen ejecutivo")
p(
    "OpenLM es un portal empresarial de notebooks que permite consultar documentos mediante preguntas en lenguaje natural. La solución recibe archivos o fuentes web, extrae su contenido, lo organiza en fragmentos consultables y genera respuestas basadas en la evidencia localizada. Cada respuesta incluye referencias al documento, página o sección y el pasaje utilizado."
)
p(
    "La inteligencia artificial se implementa mediante Recuperación Aumentada por Generación (RAG). OpenLM combina BM25 para coincidencia lexical, embeddings para similitud semántica y un modelo de lenguaje preentrenado para redactar la respuesta. La recuperación híbrida permite localizar tanto coincidencias directas como contenidos expresados con vocabulario diferente."
)
p(
    "La regla de funcionamiento es que el modelo recibe únicamente el contexto seleccionado de los documentos del notebook. Cuando no se localiza evidencia apropiada, la aplicación devuelve una respuesta controlada de tipo blocked. De esta forma, el sistema se mantiene orientado al corpus proporcionado por el usuario."
)
tbl(
    ["Capacidad", "Implementación en OpenLM"],
    [
        ("Organización", "Notebooks independientes por área, proyecto o tema."),
        ("Ingesta", "PDF, DOCX, XLSX/XLS/CSV, Markdown, TXT, imágenes y URL."),
        ("Recuperación", "BM25 local más embeddings y fusión híbrida."),
        ("Generación", "Modelo meta/llama-3.1-8b-instruct mediante NVIDIA NIM."),
        ("Trazabilidad", "Documento, página/sección, score y pasaje exacto."),
        ("Interfaz", "Portal React con carga de fuentes, chat y citas interactivas."),
        ("Persistencia", "Metadatos, chunks y embeddings en almacenamiento local."),
    ],
    [5, 10],
)

h("2. Problema abordado y contexto")
h("2.1 Contexto organizacional", 2)
p(
    "Las organizaciones acumulan conocimiento en documentos de distintos formatos. La búsqueda manual consume tiempo porque requiere identificar el archivo correcto, localizar el pasaje y comprobar que la respuesta corresponde a la versión disponible. Además, un chatbot general no garantiza que su respuesta provenga de los documentos autorizados por la organización."
)
p(
    "OpenLM centraliza el proceso de consulta sin eliminar la posibilidad de verificación. Los notebooks separan el conocimiento por proyecto o área, y las citas permiten revisar el fragmento original utilizado por la inteligencia artificial."
)
h("2.2 Objetivo general", 2)
p(
    "Diseñar e implementar una solución de inteligencia artificial capaz de responder preguntas en lenguaje natural utilizando únicamente la información recuperada de documentos suministrados por el usuario, con evidencia verificable y una experiencia de consulta clara."
)
h("2.3 Objetivos específicos", 2)
bullets(
    [
        "Procesar documentos heterogéneos mediante una canalización común de extracción y normalización.",
        "Dividir el contenido en pasajes adecuados para recuperación lexical y semántica.",
        "Combinar BM25 y embeddings para recuperar evidencia relevante.",
        "Generar respuestas en el mismo idioma de la pregunta.",
        "Presentar citas con documento, ubicación, score y contenido.",
        "Controlar las preguntas que no disponen de evidencia documental.",
        "Mantener una solución local, reproducible y fácil de demostrar.",
    ]
)
h("2.4 Usuarios y casos de uso", 2)
tbl(
    ["Usuario", "Caso de uso"],
    [
        ("Equipo administrativo", "Consultar políticas, procedimientos e informes."),
        ("Equipo de proyecto", "Concentrar documentación y resolver preguntas operativas."),
        ("Área académica", "Analizar programas, lecturas y documentos institucionales."),
        ("Investigación", "Ubicar hechos y pasajes dentro de un corpus delimitado."),
    ],
    [5, 10],
)

h("3. Diseño técnico final")
h("3.1 Arquitectura general", 2)
code(
    "Usuario\n"
    "  ↓\n"
    "Frontend React/Vite\n"
    "  ↓\n"
    "API Express/TypeScript\n"
    "  ├── Ingesta → extracción → chunking → embeddings → almacenamiento\n"
    "  └── Consulta → BM25 + búsqueda semántica → fusión → contexto → LLM\n"
    "                                                         ↓\n"
    "                                                Respuesta + citas"
)
tbl(
    ["Componente", "Responsabilidad", "Ubicación"],
    [
        ("API", "Expone proyectos, documentos, preguntas, perfil y salud.", "OpenLM-be/src/routes"),
        ("Extracción", "Convierte fuentes en secciones con ubicación.", "services/document-extractor.ts"),
        ("PDF", "Extrae texto conservando el número de página.", "services/pdf-extractor.ts"),
        ("Chunking", "Crea pasajes solapados con metadatos.", "services/chunker.ts"),
        ("Embeddings", "Vectoriza pasajes y consultas.", "services/embeddings.ts"),
        ("Retriever", "Calcula BM25, similitud coseno y fusión.", "services/retriever.ts"),
        ("Servicio RAG", "Selecciona contexto, llama al modelo y crea fuentes.", "services/ask-service.ts"),
        ("Proveedor IA", "Consume NVIDIA NIM.", "services/ai-provider.ts"),
        ("Storage", "Persiste proyectos, documentos, chunks y perfiles.", "services/storage.ts"),
        ("Frontend", "Presenta notebooks, fuentes, chat y citas.", "OpenLM-fe/app/src"),
    ],
    [3.5, 7, 5],
)

h("3.2 Flujo de carga y preparación", 2)
bullets(
    [
        "El usuario crea o abre un notebook.",
        "Selecciona un archivo, lo arrastra al panel de fuentes o importa una URL.",
        "El backend valida el proyecto, tipo del documento y tamaño de la carga.",
        "El extractor transforma la fuente en texto organizado por páginas, hojas o secciones.",
        "El texto se normaliza y se divide en pasajes con solapamiento.",
        "Cada pasaje recibe identificadores, ubicación, índice y estimación de tokens.",
        "El servicio de embeddings calcula el vector semántico de cada pasaje.",
        "Los metadatos, pasajes y vectores se guardan y el documento queda disponible para consultas.",
    ],
    True,
)
h("3.3 Formatos de datos", 2)
tbl(
    ["Formato", "Tecnología", "Referencia conservada"],
    [
        ("PDF", "pdfjs-dist", "Página"),
        ("DOCX", "mammoth", "Sección"),
        ("XLSX/XLS/CSV", "xlsx", "Hoja/sección"),
        ("Markdown/MDX/TXT", "Lectura y normalización", "Sección"),
        ("PNG/JPG/JPEG/WEBP/GIF", "tesseract.js", "Imagen/sección"),
        ("Páginas web y archivos remotos", "fetch y cheerio", "URL/sección"),
    ],
    [4, 6, 5],
)
h("3.4 Chunking", 2)
p(
    "El chunker trabaja a nivel de pasajes. Las secciones cortas se conservan completas y las extensas se dividen preferentemente en límites de oraciones o viñetas. Un solapamiento entre pasajes conserva el contexto que podría quedar dividido en un corte. Los valores configurados son 600 caracteres como objetivo, 120 de solapamiento y 900 como máximo."
)
tbl(
    ["Dato de un chunk", "Utilidad"],
    [
        ("documentId y projectId", "Relacionan el pasaje con su documento y notebook."),
        ("content", "Texto recuperable y visible como evidencia."),
        ("pageNumber/locationLabel", "Permiten construir la cita."),
        ("chunkIndex", "Conserva el orden de lectura y permite localizar vecinos."),
        ("tokenEstimate", "Estima el volumen de contexto."),
        ("embedding", "Representación vectorial para búsqueda semántica."),
    ],
    [5, 10],
)

h("4. Inteligencia artificial y recuperación")
h("4.1 BM25", 2)
p(
    "BM25 asigna un score a cada pasaje de acuerdo con los términos de la consulta. Considera frecuencia del término, rareza dentro del corpus y longitud del pasaje. OpenLM normaliza mayúsculas y acentos, elimina palabras comunes en español e inglés y convierte números romanos y arábigos a una representación común. Así, expresiones como “avance II” y “avance 2” pueden coincidir."
)
h("4.2 Embeddings semánticos", 2)
p(
    "Cada pasaje puede almacenar un embedding calculado con nvidia/llama-nemotron-embed-1b-v2. Cuando una consulta presenta cobertura lexical limitada, OpenLM calcula un embedding de tipo query y compara su similitud coseno con los vectores del corpus. Esto permite recuperar paráfrasis, sinónimos y formulaciones que no comparten exactamente las mismas palabras."
)
h("4.3 Estrategia híbrida y eficiencia", 2)
p(
    "La recuperación se ejecuta por niveles. Si BM25 encuentra un resultado con alta cobertura de los términos de la pregunta, se utiliza la ruta lexical y se evita una llamada adicional. Si la cobertura es menor al valor configurado y existen embeddings, se activa la ruta semántica. Los scores de ambas rutas se normalizan y fusionan con un peso semántico de 0,6."
)
h("4.4 Expansión contextual", 2)
p(
    "Los mejores resultados pueden ampliarse con pasajes vecinos del mismo documento. Esta operación ayuda cuando una tabla, fecha, encabezado o elemento de una lista quedó separado del texto que lo explica. Después, los pasajes de una misma página se fusionan en orden de lectura para entregar un contexto continuo y una cita clara."
)
h("4.5 Compuerta de relevancia", 2)
p(
    "Antes de invocar al modelo generativo, OpenLM verifica que existan fragmentos candidatos. Si la recuperación no produce evidencia, devuelve status blocked con una explicación para reformular la pregunta o cargar una fuente pertinente. Las preguntas de resumen disponen de una ruta específica que selecciona los primeros pasajes del notebook."
)
h("4.6 Generación fundamentada", 2)
p(
    "El contexto enviado a NVIDIA NIM se forma con bloques numerados como [Source 1 - Page 2]. El prompt de sistema instruye al modelo a utilizar exclusivamente ese contexto, responder de forma directa, citar las fuentes, reconocer cuando el contexto no contiene la respuesta y utilizar el mismo idioma de la pregunta."
)
tbl(
    ["Parámetro", "Valor", "Propósito"],
    [
        ("Modelo generativo", "meta/llama-3.1-8b-instruct", "Redacción de respuestas."),
        ("Temperatura", "0.35 en el flujo de preguntas", "Respuestas estables y enfocadas."),
        ("Máximo de salida", "1024 tokens por defecto", "Control de extensión."),
        ("top_p", "0.95", "Muestreo del modelo."),
        ("Thinking", "Desactivado", "Respuesta directa."),
        ("Máximo de contexto", "8 chunks candidatos", "Control del contexto recuperado."),
    ],
    [4.5, 5, 5.5],
)

h("5. Respuesta, citas e interpretabilidad")
p(
    "El endpoint de preguntas devuelve una estructura con status, answer y sources. Cada fuente identifica el documento, la página o sección, el chunk, el score y el contenido exacto utilizado. Esta estructura hace que la respuesta sea auditable desde la interfaz."
)
code(
    '{\n  "status": "answered",\n  "answer": "Respuesta basada en las fuentes...",\n'
    '  "sources": [{\n    "documentName": "Documento.pdf",\n'
    '    "pageNumber": 8,\n    "locationLabel": "Page 8",\n'
    '    "score": 0.82,\n    "content": "Pasaje utilizado..."\n  }]\n}'
)
bullets(
    [
        "Los marcadores insertados en la respuesta son clicables.",
        "Los chips de fuentes permiten inspeccionar el pasaje.",
        "Los PDF pueden abrirse directamente en la página citada.",
        "Los pasajes recientes se conservan temporalmente en el cliente para consultarlos sin otra llamada al modelo.",
        "Los estados answered, blocked y error se muestran de manera diferenciada.",
    ]
)

h("6. Interfaz y experiencia de uso")
pic(Path("OpenLM-fe/screenshots/login.png"), "Figura 1. Pantalla de acceso al portal OpenLM.")
pic(Path("OpenLM-fe/screenshots/dashboard.png"), "Figura 2. Dashboard con notebooks y estados.")
pic(Path("OpenLM-fe/screenshots/notebooks.png"), "Figura 3. Vista de todos los notebooks.")
pic(Path("OpenLM-fe/screenshots/workspace.png"), "Figura 4. Workspace con fuentes, chat y citas.")
tbl(
    ["Vista", "Función"],
    [
        ("Dashboard", "Resume notebooks, documentos y estados."),
        ("All notebooks", "Lista y busca espacios de conocimiento."),
        ("Workspace", "Carga fuentes y realiza preguntas."),
        ("Recent questions", "Muestra consultas recientes."),
        ("Files", "Reúne los documentos cargados."),
        ("Teams", "Presenta información general del espacio."),
        ("Account", "Permite actualizar el nombre visible."),
    ],
    [5, 10],
)

h("7. Evidencias de funcionamiento")
h("7.1 Componentes integrados", 2)
tbl(
    ["Evidencia", "Resultado registrado"],
    [
        ("Compilación del backend", "TypeScript compila mediante npm run build."),
        ("Compilación del frontend", "Vite genera el paquete de producción."),
        ("Proyectos en almacenamiento", "2 proyectos registrados."),
        ("Documentos procesados", "2 archivos PDF: uno de 10 páginas y otro de 27 páginas."),
        ("Fragmentos generados", "152 chunks almacenados."),
        ("Indexación semántica", "152 chunks con embedding."),
        ("Interacción documentada", "Workspace con respuesta, citas y pasajes visibles."),
    ],
    [6, 9],
)
h("7.2 Casos funcionales", 2)
tbl(
    ["Caso", "Comportamiento de OpenLM"],
    [
        ("Carga de PDF", "Extrae páginas, crea chunks, genera embeddings y marca processed."),
        ("Pregunta con coincidencia directa", "BM25 localiza pasajes y el LLM responde con citas."),
        ("Pregunta con paráfrasis", "La ruta semántica complementa los resultados lexicales."),
        ("Contenido dividido", "La expansión de vecinos recupera información adyacente."),
        ("Pregunta general de resumen", "El fallback reúne los primeros pasajes del corpus."),
        ("Pregunta sin evidencia", "Devuelve blocked sin construir una respuesta documental."),
        ("Consulta de cita", "La interfaz presenta el pasaje y abre el PDF en su página."),
    ],
    [6, 9],
)

h("8. Monitoreo y criterios de evaluación")
p(
    "OpenLM produce señales que permiten observar la canalización completa. Durante la ingesta registra estado, páginas y chunks. Durante la consulta devuelve el estado de la respuesta y el score de cada fuente. El endpoint de salud informa disponibilidad, timestamp y tiempo de actividad."
)
tbl(
    ["Indicador", "Aplicación"],
    [
        ("Precision@K", "Proporción de pasajes recuperados que contienen evidencia."),
        ("Recall@K", "Cobertura de la evidencia disponible dentro de los primeros K resultados."),
        ("MRR", "Posición del primer pasaje correcto."),
        ("Exactitud factual", "Correspondencia entre respuesta y documentos."),
        ("Groundedness", "Respaldo documental de las afirmaciones."),
        ("Exactitud de cita", "Correspondencia entre la afirmación y su página o sección."),
        ("Tasa de bloqueo", "Comportamiento ante preguntas sin evidencia."),
        ("Latencia", "Tiempo de recuperación y generación."),
    ],
    [5, 10],
)
h("8.1 Comparaciones del diseño", 2)
tbl(
    ["Enfoque", "Característica"],
    [
        ("BM25", "Rápido, local e interpretable para coincidencias de términos."),
        ("Embeddings", "Recuperación por significado para paráfrasis y sinónimos."),
        ("Híbrido", "Integra precisión lexical y cobertura semántica."),
        ("Híbrido con vecinos", "Añade continuidad para tablas, listas y hechos divididos."),
    ],
    [6, 9],
)

h("9. Herramientas y tecnologías")
tbl(
    ["Capa", "Tecnologías"],
    [
        ("Frontend", "React 19, TypeScript, Vite y React Router."),
        ("Backend", "Node.js, Express y TypeScript."),
        ("IA generativa", "NVIDIA NIM y meta/llama-3.1-8b-instruct."),
        ("Embeddings", "NVIDIA NIM y llama-nemotron-embed-1b-v2."),
        ("Recuperación", "BM25, similitud coseno y fusión normalizada."),
        ("Extracción", "pdfjs-dist, mammoth, xlsx, cheerio y tesseract.js."),
        ("Persistencia", "JSON local y archivos originales en disco."),
        ("Control de versiones", "Git con ramas de trabajo y Pull Requests."),
    ],
    [5, 10],
)

h("10. Configuración")
tbl(
    ["Variable", "Valor usado", "Descripción"],
    [
        ("PORT", "4000", "Puerto del backend."),
        ("FRONTEND_URL", "http://localhost:5173", "Origen permitido."),
        ("NVIDIA_BASE_URL", "https://integrate.api.nvidia.com/v1", "Endpoint del proveedor."),
        ("NVIDIA_MODEL", "meta/llama-3.1-8b-instruct", "Modelo generativo."),
        ("NVIDIA_EMBED_MODEL", "nvidia/llama-nemotron-embed-1b-v2", "Modelo semántico."),
        ("MIN_RELEVANCE_SCORE", "0.05", "Piso inicial de score BM25."),
        ("MAX_CONTEXT_CHUNKS", "8", "Cantidad máxima de candidatos."),
        ("SEMANTIC_TRIGGER_COVERAGE", "0.8", "Control de activación semántica."),
        ("SEMANTIC_WEIGHT", "0.6", "Peso semántico en la fusión."),
        ("CHUNK_TARGET_CHARS", "600", "Tamaño objetivo."),
        ("CHUNK_OVERLAP_CHARS", "120", "Solapamiento."),
        ("CHUNK_MAX_CHARS", "900", "Tamaño máximo."),
        ("MAX_UPLOAD_SIZE_MB", "20", "Tamaño máximo de archivo."),
        ("MAX_QUESTION_LENGTH", "1000", "Longitud máxima de pregunta."),
    ],
    [5.5, 5.5, 4],
)

h("11. Reproducción de la solución")
h("11.1 Requisitos", 2)
bullets(
    [
        "Node.js y npm.",
        "Acceso a NVIDIA NIM.",
        "Clave NVIDIA configurada en OpenLM-be/.env.",
        "Puertos 4000 y 5173 disponibles o configurados con otros valores.",
    ]
)
h("11.2 Backend", 2)
code("cd OpenLM-be\nnpm install\nnpm run build\nnpm run dev")
h("11.3 Frontend", 2)
code("cd OpenLM-fe/app\nnpm install\nnpm run build\nnpm run dev")
h("11.4 Demostración", 2)
bullets(
    [
        "Abrir http://localhost:5173.",
        "Ingresar al portal y crear un notebook.",
        "Cargar una fuente compatible y esperar el estado Ready/processed.",
        "Realizar una pregunta directamente relacionada con la fuente.",
        "Revisar la respuesta, las citas y el pasaje utilizado.",
        "Abrir la fuente original desde la cita.",
        "Realizar una pregunta ajena al documento para observar la respuesta controlada.",
    ],
    True,
)

h("12. Seguridad y uso responsable")
bullets(
    [
        "La clave del proveedor se mantiene en el backend y no se expone al navegador.",
        "Los documentos se separan lógicamente mediante projectId.",
        "El modelo recibe pasajes seleccionados en lugar del corpus completo.",
        "Las citas permiten revisar la evidencia antes de utilizar una respuesta.",
        "Las preguntas sin evidencia se representan mediante un estado controlado.",
        "Las respuestas deben interpretarse como asistencia documental y conservar supervisión humana en decisiones de alto impacto.",
    ]
)

h("13. Conclusiones")
p(
    "OpenLM integra una canalización completa de inteligencia artificial documental: adquisición de fuentes, extracción, normalización, chunking, embeddings, recuperación híbrida, selección de contexto, generación y presentación de evidencia. La combinación de BM25 y embeddings permite atender tanto coincidencias exactas como consultas semánticas."
)
p(
    "La arquitectura conserva interpretabilidad mediante citas y pasajes, optimiza el uso del proveedor al activar embeddings de consulta solo cuando la cobertura lexical lo requiere y reconstruye contexto mediante expansión de vecinos. La interfaz convierte este proceso técnico en una experiencia de notebooks y preguntas fácil de utilizar."
)
p(
    "El resultado es una solución funcional y reproducible para consultar conocimiento organizado por documentos, con énfasis en respuestas fundamentadas y verificables."
)

h("Referencias")
for ref in [
    "Equipo OpenLM. (2026). Segundo avance del proyecto OpenLM [Documento interno].",
    "Equipo OpenLM. (2026). Repositorio y documentación técnica de OpenLM [Software].",
    "Lewis, P., et al. (2020). Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. Advances in Neural Information Processing Systems, 33.",
    "Robertson, S., & Zaragoza, H. (2009). The Probabilistic Relevance Framework: BM25 and Beyond. Foundations and Trends in Information Retrieval, 3(4), 333–389.",
    "NVIDIA. (s. f.). NVIDIA NIM APIs. https://build.nvidia.com/",
    "Tesseract OCR. (s. f.). Tesseract.js. https://github.com/naptha/tesseract.js",
]:
    x = p(ref)
    x.paragraph_format.left_indent = Cm(1)
    x.paragraph_format.first_line_indent = Cm(-1)

h("Anexo A. Endpoints principales")
tbl(
    ["Método y ruta", "Función"],
    [
        ("GET /health", "Disponibilidad y uptime."),
        ("GET /api/projects", "Lista notebooks."),
        ("POST /api/projects", "Crea un notebook."),
        ("PUT /api/projects/:id", "Actualiza un notebook."),
        ("GET /api/projects/:id/documents", "Lista fuentes."),
        ("POST /api/projects/:id/documents", "Carga y procesa un archivo."),
        ("POST /api/projects/:id/documents/url", "Importa una URL."),
        ("PUT /api/projects/:id/documents/:documentId", "Renombra una fuente."),
        ("DELETE /api/projects/:id/documents/:documentId", "Elimina una fuente y sus chunks."),
        ("GET /api/projects/:id/documents/:documentId/file", "Abre el original."),
        ("POST /api/projects/:id/ask", "Ejecuta la consulta RAG."),
        ("GET/PUT /api/profile", "Consulta o actualiza el perfil."),
    ],
    [7, 8],
)

h("Anexo B. Glosario")
tbl(
    ["Término", "Definición en OpenLM"],
    [
        ("RAG", "Arquitectura que recupera evidencia antes de generar una respuesta."),
        ("Chunk", "Pasaje de un documento usado como unidad de búsqueda."),
        ("BM25", "Algoritmo lexical que ordena pasajes por relevancia."),
        ("Embedding", "Vector que representa el significado de un texto."),
        ("Similitud coseno", "Medida de cercanía entre dos embeddings."),
        ("Fusión híbrida", "Combinación normalizada de scores lexicales y semánticos."),
        ("Relevance gate", "Decisión que determina si existe evidencia para continuar."),
        ("Grounded answer", "Respuesta construida a partir de evidencia recuperada."),
        ("Fuente", "Documento, ubicación y pasaje utilizado por el sistema."),
        ("OCR", "Extracción de texto desde imágenes."),
    ],
    [5, 10],
)

doc.core_properties.title = "Documentación técnica final — OpenLM"
doc.core_properties.subject = "Funcionamiento de la solución de Inteligencia Artificial"
doc.core_properties.author = "Equipo OpenLM"
doc.core_properties.keywords = "OpenLM, RAG, BM25, embeddings, NVIDIA NIM"

# Formato académico solicitado: absolutamente todo el documento en Arial 12.
# Títulos y subsecciones usan el mismo tamaño y color; la numeración identifica
# el nivel de la sección y la negrita distingue los encabezados del cuerpo.
for style in doc.styles:
    if hasattr(style, "font"):
        style.font.name = "Arial"
        style.font.size = Pt(12)
        style.font.color.rgb = RGBColor(0, 0, 0)
        if style.name == "Title" or style.name.startswith("Heading"):
            style.font.bold = True


def format_run(run, bold=None):
    run.font.name = "Arial"
    run.font.size = Pt(12)
    run.font.color.rgb = RGBColor(0, 0, 0)
    r_pr = run._element.get_or_add_rPr()
    r_fonts = r_pr.rFonts
    if r_fonts is None:
        r_fonts = OxmlElement("w:rFonts")
        r_pr.insert(0, r_fonts)
    for attribute in ("ascii", "hAnsi", "eastAsia", "cs"):
        r_fonts.set(qn(f"w:{attribute}"), "Arial")
    if bold is not None:
        run.bold = bold


for paragraph in doc.paragraphs:
    is_heading = paragraph.style.name == "Title" or paragraph.style.name.startswith("Heading")
    for run in paragraph.runs:
        format_run(run, True if is_heading else None)

for table in doc.tables:
    for row_number, row in enumerate(table.rows):
        for cell in row.cells:
            for paragraph in cell.paragraphs:
                for run in paragraph.runs:
                    format_run(run, True if row_number == 0 else None)

for current_section in doc.sections:
    for area in (current_section.header, current_section.footer):
        for paragraph in area.paragraphs:
            for run in paragraph.runs:
                format_run(run)

OUT.parent.mkdir(parents=True, exist_ok=True)
doc.save(OUT)
print(OUT)
