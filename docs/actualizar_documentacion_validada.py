from copy import deepcopy
from pathlib import Path
import re
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn


ROOT = Path(__file__).resolve().parents[1]
BASE = Path("/mnt/d/0000PROYECTOS_U/AI/Documentacion_Avance-Final_OpenLM.docx")
OUT = Path("/mnt/d/0000PROYECTOS_U/AI/Documentacion_Avance-Final_OpenLM_CORREGIDA.docx")
BLUE = "17365D"


def find_paragraph(document, exact_text):
    for paragraph in document.paragraphs:
        if paragraph.text.strip() == exact_text:
            return paragraph
    raise ValueError(f"No se encontró el encabezado: {exact_text}")


def set_cell(cell, value, header=False):
    cell.text = str(value)
    if header:
        properties = cell._tc.get_or_add_tcPr()
        shade = OxmlElement("w:shd")
        shade.set(qn("w:fill"), BLUE)
        properties.append(shade)
    for paragraph in cell.paragraphs:
        for run in paragraph.runs:
            run.font.name = "Arial"
            run.font.size = Pt(12)
            if header:
                run.bold = True
                run.font.color.rgb = RGBColor(255, 255, 255)


def add_table(document, headers, rows):
    table = document.add_table(rows=1, cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for index, value in enumerate(headers):
        set_cell(table.rows[0].cells[index], value, True)
    for row in rows:
        cells = table.add_row().cells
        for index, value in enumerate(row):
            set_cell(cells[index], value)
    document.add_paragraph()
    return table


def add_paragraph(document, text, style=None):
    paragraph = document.add_paragraph(text, style=style)
    paragraph.paragraph_format.space_after = Pt(6)
    paragraph.paragraph_format.line_spacing = 1.15
    return paragraph


def insert_staging_before(document, anchor_text, build):
    anchor = find_paragraph(document, anchor_text)
    staging = Document()
    build(staging)
    body = staging._element.body
    for element in list(body):
        if element.tag == qn("w:sectPr"):
            continue
        anchor._p.addprevious(deepcopy(element))


def training_section(staging):
    add_paragraph(staging, "4.7 Entrenamiento, indexación y ajuste", "Heading 2")
    add_paragraph(
        staging,
        "OpenLM no requiere entrenamiento ni fine-tuning de los pesos del modelo generativo. "
        "La solución utiliza dos modelos preentrenados ofrecidos mediante NVIDIA NIM: "
        "meta/llama-3.1-8b-instruct para generación y nvidia/llama-nemotron-embed-1b-v2 "
        "para representaciones semánticas. La inferencia se realiza por API y los pesos no se "
        "modifican con los documentos de la organización.",
    )
    add_paragraph(
        staging,
        "En este tipo de arquitectura RAG, la etapa equivalente a preparación del modelo es la "
        "indexación del conocimiento: extracción de texto, normalización, división en chunks, "
        "cálculo de embeddings y almacenamiento. El ajuste se concentra en parámetros del "
        "sistema —tamaño y solapamiento de chunks, umbral BM25, cobertura de activación "
        "semántica, peso de fusión y cantidad de contexto— sin reentrenar el LLM.",
    )
    add_table(
        staging,
        ["Etapa", "Procedimiento aplicado", "Resultado"],
        [
            ("Preparación", "Extracción y normalización por página o sección.", "Corpus textual trazable."),
            ("Indexación lexical", "Tokenización bilingüe y cálculo BM25 durante cada consulta.", "Scores lexicales interpretables."),
            ("Indexación semántica", "Embedding passage calculado una vez por chunk.", "152 vectores almacenados."),
            ("Inferencia", "Embedding query, fusión híbrida y generación con contexto.", "Respuesta con fuentes."),
            ("Ajuste", "Parámetros configurables en .env.", "Comportamiento reproducible."),
        ],
    )


def validation_section(staging):
    add_paragraph(staging, "8. VALIDACIÓN Y ANÁLISIS DE RESULTADOS", "Heading 1")
    add_paragraph(staging, "8.1 Conjunto de datos utilizado", "Heading 2")
    add_paragraph(
        staging,
        "La validación utilizó los dos documentos realmente procesados en el almacenamiento de "
        "OpenLM. Ambos fueron cargados por el equipo como fuentes de prueba y quedaron en estado "
        "processed. En conjunto representan 37 páginas, 152 chunks y 152 embeddings.",
    )
    add_table(
        staging,
        ["Documento", "Origen y contenido", "Volumen", "Justificación de uso"],
        [
            (
                "Infocoti",
                "Documento técnico interno cargado en el notebook InfoCOTI. Describe la integración "
                "Neo4j, ETL, modelo de grafo, variables y módulos frontend/backend.",
                "10 páginas; 26 chunks.",
                "Contiene nombres técnicos, rutas, propiedades y configuraciones precisas en inglés."
            ),
            (
                "16-0584 Inteligencia Artificial.pdf",
                "Programa del curso de Inteligencia Artificial de ULACIT: datos académicos, contenidos, "
                "rúbricas, entregables, bibliografía y cronograma.",
                "27 páginas; 126 chunks.",
                "Aporta español, tablas aplanadas, porcentajes, semanas y respuestas distribuidas."
            ),
        ],
    )
    add_paragraph(staging, "8.2 Dataset de preguntas y etiquetas", "Heading 2")
    add_paragraph(
        staging,
        "Se construyó un conjunto de 26 preguntas: 20 respondibles y 6 controles fuera de dominio. "
        "Las preguntas respondibles se distribuyeron en 12 casos sobre el programa del curso y 8 "
        "sobre InfoCOTI. Cada caso se etiquetó con documento esperado, página o páginas relevantes "
        "y hechos mínimos que debía contener la respuesta. Los seis controles abordaron geografía, "
        "cocina, deportes, medicina, clima y creación literaria, temas ausentes del corpus.",
    )
    add_table(
        staging,
        ["Grupo", "Casos", "Propósito"],
        [
            ("Curso de IA", "12", "Metadatos, contenidos, cronograma, porcentajes y bibliografía."),
            ("InfoCOTI", "8", "Arquitectura, modelo de grafo, configuración y módulos."),
            ("Fuera de dominio", "6", "Verificar que no se responda con conocimiento general."),
            ("Total", "26", "Evaluación de recuperación y respuesta extremo a extremo."),
        ],
    )
    add_paragraph(staging, "8.3 Metodología de validación", "Heading 2")
    for item in [
        "Se congeló el corpus existente en storage/db.json y se conservaron sus embeddings.",
        "Se ejecutó cada pregunta contra el notebook correspondiente mediante POST /api/projects/:projectId/ask.",
        "Para recuperación se compararon BM25, embeddings, fusión híbrida y fusión híbrida con expansión de vecinos usando exactamente las mismas 20 preguntas respondibles.",
        "Precision@5 y Recall@5 se calcularon a nivel de chunk, considerando relevantes los pasajes de la página etiquetada; MRR midió la posición del primer pasaje relevante y Hit@5 su presencia entre los cinco primeros.",
        "La exactitud factual se verificó mediante hechos clave normalizados; la exactitud de cita comprobó documento y página; groundedness exigió simultáneamente respuesta correcta, cita correcta y evidencia textual o estructural suficiente.",
        "El control fuera de dominio se consideró correcto cuando el backend bloqueó o el asistente emitió una negativa explícita sin contestar con conocimiento general.",
        "La latencia se midió de extremo a extremo, incluyendo recuperación, llamadas a NVIDIA NIM y construcción de la respuesta.",
    ]:
        add_paragraph(staging, item, "List Number")

    add_paragraph(staging, "8.4 Resultados cuantitativos", "Heading 2")
    add_table(
        staging,
        ["Métrica", "Resultado", "Interpretación"],
        [
            ("Precision@5 del enfoque híbrido", "34,0 %", "Proporción media de chunks Top‑5 ubicados en la página de evidencia."),
            ("Recall@5 del enfoque híbrido", "58,9 %", "Cobertura media de los chunks etiquetados en las páginas relevantes."),
            ("MRR", "0,892", "El primer pasaje correcto apareció, en promedio, cerca de la primera posición."),
            ("Hit@5", "100 % (20/20)", "Todas las preguntas tuvieron evidencia correcta entre los cinco primeros chunks."),
            ("Exactitud factual", "100 % (20/20)", "Todas las respuestas incluyeron los hechos mínimos esperados."),
            ("Groundedness de hechos clave", "100 % (20/20)", "Los hechos evaluados estuvieron respaldados por la evidencia devuelta."),
            ("Exactitud de citas", "100 % (20/20)", "Todas las respuestas citaron el documento y la página esperados."),
            ("Control fuera de dominio", "100 % (6/6)", "Todas las consultas recibieron una negativa explícita sin respuesta general."),
            ("Latencia promedio", "1,25 s", "Tiempo medio extremo a extremo en 26 consultas."),
            ("Latencia mediana", "1,16 s", "La mitad de las consultas terminó en 1,16 s o menos."),
            ("Latencia p95", "1,58 s", "El 95 % de los casos terminó dentro de 1,58 s."),
            ("Tasa de error", "0 % (0/26)", "No se registraron errores de API o proveedor durante la batería final."),
        ],
    )

    add_paragraph(staging, "8.5 Comparación experimental de recuperación", "Heading 2")
    add_table(
        staging,
        ["Enfoque", "Precision@5", "Recall@5", "MRR", "Hit@5"],
        [
            ("BM25", "31,0 %", "50,8 %", "0,792", "95 %"),
            ("Embeddings", "32,0 %", "57,3 %", "0,883", "100 %"),
            ("Híbrido", "34,0 %", "58,9 %", "0,892", "100 %"),
            ("Híbrido + vecinos", "34,0 %", "58,9 %", "0,892", "100 %"),
        ],
    )
    add_paragraph(
        staging,
        "La recuperación híbrida obtuvo el mejor resultado global: superó a BM25 en 3 puntos "
        "porcentuales de Precision@5, 8,1 puntos de Recall@5 y 0,100 de MRR. También aseguró "
        "evidencia en Top‑5 para todas las preguntas. Los embeddings mejoraron especialmente el "
        "rango del primer resultado frente a la búsqueda lexical. La expansión de vecinos mantuvo "
        "las métricas Top‑5 porque actúa después del ranking; su aporte consiste en reconstruir "
        "contexto adyacente para tablas, listas y hechos divididos entre chunks.",
    )

    add_paragraph(staging, "8.6 Evidencia de estabilidad funcional", "Heading 2")
    add_table(
        staging,
        ["Comprobación", "Resultado"],
        [
            ("Compilación backend", "npm run build completado correctamente (TypeScript)."),
            ("Compilación frontend", "npm run build completado correctamente (TypeScript + Vite)."),
            ("Endpoint de salud", "GET /health respondió status ok."),
            ("Procesamiento documental", "2/2 documentos en estado processed; 152/152 chunks con embedding."),
            ("Batería extremo a extremo", "26/26 consultas completadas; 0 errores críticos observados."),
        ],
    )
    add_paragraph(
        staging,
        "Los resultados corresponden al corpus, modelos, parámetros y dataset descritos en esta "
        "sección. Los archivos crudos permiten repetir el cálculo y auditar cada respuesta, fuente, "
        "score y tiempo individual.",
    )


def resources_section(staging):
    add_paragraph(staging, "12.4 Repositorio y recursos entregados", "Heading 2")
    add_paragraph(
        staging,
        "El código se organiza en el repositorio https://github.com/pabloevv/v2Proyecto_final. "
        "La solución se reproduce desde la raíz del proyecto conservando los archivos lock de npm "
        "y configurando la clave de NVIDIA únicamente en el backend.",
    )
    add_table(
        staging,
        ["Recurso", "Ubicación", "Contenido"],
        [
            ("Código backend", "OpenLM-be/src/", "Rutas, extracción, chunking, recuperación, IA y almacenamiento."),
            ("Código frontend", "OpenLM-fe/app/src/", "Portal, notebooks, fuentes, chat y citas."),
            ("Dependencias", "OpenLM-be/package-lock.json y OpenLM-fe/app/package-lock.json", "Versiones reproducibles."),
            ("Configuración", "OpenLM-be/.env", "Variables de ejecución; la API key se distribuye de forma privada."),
            ("Corpus local", "OpenLM-be/storage/", "db.json, documentos, 152 chunks y embeddings."),
            ("Dataset de validación", "OpenLM-be/evaluation/dataset.json", "26 preguntas y etiquetas esperadas."),
            ("Script de evaluación", "OpenLM-be/evaluation/run_evaluation.py", "Métricas, comparación y prueba extremo a extremo."),
            ("Resultados detallados", "OpenLM-be/evaluation/results/evaluation_results.json", "Respuestas, fuentes, scores y latencias."),
            ("Resultados tabulares", "OpenLM-be/evaluation/results/*.csv", "Métricas por pregunta y enfoque."),
            ("Modelos", "NVIDIA NIM", "Llama 3.1 8B Instruct y Llama Nemotron Embed 1B v2; no se adjuntan pesos."),
            ("Documentación", "README.md, IA_Y_REGLAS.md y este documento", "Instalación, arquitectura y comportamiento."),
        ],
    )
    add_paragraph(staging, "12.5 Reproducción de la evaluación", "Heading 2")
    add_paragraph(
        staging,
        "Con el backend activo y NVIDIA_API_KEY configurada, la evaluación se ejecuta desde "
        "OpenLM-be mediante: python3 evaluation/run_evaluation.py --api-base http://localhost:4000. "
        "El script actualiza automáticamente los archivos JSON y CSV de evaluation/results/.",
    )


def conclusions_addition(staging):
    add_paragraph(
        staging,
        "La validación final confirmó evidencia correcta en el Top‑5 para 20/20 preguntas, "
        "100 % de exactitud factual, groundedness y citas en los hechos evaluados, rechazo "
        "controlado en 6/6 consultas fuera de dominio y 0 errores en 26 ejecuciones. La "
        "comparación mostró que la recuperación híbrida fue el enfoque más sólido, con "
        "Precision@5 de 34,0 %, Recall@5 de 58,9 % y MRR de 0,892.",
    )


doc = Document(BASE)
insert_staging_before(doc, "RESPUESTA, CITAS E INTERPRETABILIDAD", training_section)
insert_staging_before(doc, "MONITOREO Y CRITERIOS DE EVALUACIÓN", validation_section)
insert_staging_before(doc, "SEGURIDAD Y USO RESPONSABLE", resources_section)
insert_staging_before(doc, "Referencias", conclusions_addition)

# Numeración explícita de todas las secciones del documento base.
heading_map = {
    "RESUMEN EJECUTIVO": "1. RESUMEN EJECUTIVO",
    "PROBLEMA ABORDADO Y CONTEXTO": "2. PROBLEMA ABORDADO Y CONTEXTO",
    "Contexto organizacional": "2.1 Contexto organizacional",
    "Objetivo general": "2.2 Objetivo general",
    "Objetivos específicos": "2.3 Objetivos específicos",
    "Usuarios y casos de uso": "2.4 Usuarios y casos de uso",
    "DISEÑO TÉCNICO FINAL": "3. DISEÑO TÉCNICO FINAL",
    "Arquitectura general": "3.1 Arquitectura general",
    "Flujo de carga y preparación": "3.2 Flujo de carga y preparación",
    "Formatos de datos": "3.3 Formatos de datos",
    "Chunking": "3.4 Chunking",
    "INTELIGENCIA ARTIFICIAL Y RECUPERACIÓN": "4. INTELIGENCIA ARTIFICIAL Y RECUPERACIÓN",
    "BM25": "4.1 BM25",
    "Embeddings semánticos": "4.2 Embeddings semánticos",
    "Estrategia híbrida y eficiencia": "4.3 Estrategia híbrida y eficiencia",
    "Expansión contextual": "4.4 Expansión contextual",
    "Compuerta de relevancia": "4.5 Compuerta de relevancia",
    "Generación fundamentada": "4.6 Generación fundamentada",
    "RESPUESTA, CITAS E INTERPRETABILIDAD": "5. RESPUESTA, CITAS E INTERPRETABILIDAD",
    "INTERFAZ Y EXPERIENCIA DE USO": "6. INTERFAZ Y EXPERIENCIA DE USO",
    "EVIDENCIAS DE FUNCIONAMIENTO": "7. EVIDENCIAS DE FUNCIONAMIENTO",
    "Componentes integrados": "7.1 Componentes integrados",
    "Casos funcionales": "7.2 Casos funcionales",
    "MONITOREO Y CRITERIOS DE EVALUACIÓN": "9. MONITOREO Y CRITERIOS DE EVALUACIÓN",
    "HERRAMIENTAS Y TECNOLOGÍAS": "10. HERRAMIENTAS Y TECNOLOGÍAS",
    "CONFIGURACIÓN": "11. CONFIGURACIÓN",
    "REPRODUCCIÓN DE LA SOLUCIÓN": "12. REPRODUCCIÓN DE LA SOLUCIÓN",
    "Requisitos": "12.1 Requisitos",
    "Backend": "12.2 Backend",
    "Frontend": "12.3 Frontend",
    "Demostración": "12.4 Demostración",
    "SEGURIDAD Y USO RESPONSABLE": "13. SEGURIDAD Y USO RESPONSABLE",
    "CONCLUSIONES": "14. CONCLUSIONES",
    "Referencias": "15. REFERENCIAS",
    "Anexo B. Glosario": "ANEXO A. GLOSARIO",
}

# La inserción de recursos ocupa 12.4 y 12.5; la demostración pasa a 12.3 y
# backend/frontend se agrupan como subsecciones de ejecución.
heading_map["Backend"] = "12.2 Backend"
heading_map["Frontend"] = "12.3 Frontend"
heading_map["Demostración"] = "12.4 Demostración"
# Los recursos se insertan después de la demostración con 12.5 y 12.6.
for paragraph in doc.paragraphs:
    text = paragraph.text.strip()
    if text in heading_map:
        paragraph.text = heading_map[text]

# Ajustar la numeración de los encabezados insertados para mantener secuencia.
for paragraph in doc.paragraphs:
    replacements = {
        "12.4 Repositorio y recursos entregados": "12.5 Repositorio y recursos entregados",
        "12.5 Reproducción de la evaluación": "12.6 Reproducción de la evaluación",
    }
    if paragraph.text.strip() in replacements:
        paragraph.text = replacements[paragraph.text.strip()]

# Los bloques insertados provienen de un documento temporal cuyos identificadores
# internos de estilo son distintos a los de la plantilla base. Reasignarlos a los
# estilos reales del Word base conserva negrita, navegación y tabla de contenido.
inserted_heading_levels = {
    "4.7 Entrenamiento, indexación y ajuste": 2,
    "8. VALIDACIÓN Y ANÁLISIS DE RESULTADOS": 1,
    "8.1 Conjunto de datos utilizado": 2,
    "8.2 Dataset de preguntas y etiquetas": 2,
    "8.3 Metodología de validación": 2,
    "8.4 Resultados cuantitativos": 2,
    "8.5 Comparación experimental de recuperación": 2,
    "8.6 Evidencia de estabilidad funcional": 2,
    "12.5 Repositorio y recursos entregados": 2,
    "12.6 Reproducción de la evaluación": 2,
}
inside_methodology = False
for paragraph in doc.paragraphs:
    text = paragraph.text.strip()
    if text in inserted_heading_levels:
        paragraph.style = f"Heading {inserted_heading_levels[text]}"
    if text == "8.3 Metodología de validación":
        inside_methodology = True
        continue
    if text == "8.4 Resultados cuantitativos":
        inside_methodology = False
    elif inside_methodology and text:
        paragraph.style = "List Number"

# El Word base ya vincula Heading 1 y Heading 2 con una lista multinivel
# automática (numId 10). Los números nunca deben formar parte del texto del
# encabezado: Word los calcula y renumera al insertar, eliminar o mover títulos.
manual_number = re.compile(r"^\d+(?:\.\d+)*\.?\s+")
for paragraph in doc.paragraphs:
    if paragraph.style.name in ("Heading 1", "Heading 2"):
        clean_text = manual_number.sub("", paragraph.text.strip())
        if clean_text != paragraph.text.strip():
            paragraph.text = clean_text

# Arial 12 en todo el documento; títulos y subtítulos en negrita, mismo tamaño.
for style in doc.styles:
    if hasattr(style, "font"):
        style.font.name = "Arial"
        style.font.size = Pt(12)
        style.font.color.rgb = RGBColor(0, 0, 0)
        if style.name == "Title" or style.name.startswith("Heading"):
            style.font.bold = True


def format_run(run, force_bold=None, color="000000"):
    run.font.name = "Arial"
    run.font.size = Pt(12)
    run.font.color.rgb = RGBColor.from_string(color)
    properties = run._element.get_or_add_rPr()
    fonts = properties.rFonts
    if fonts is None:
        fonts = OxmlElement("w:rFonts")
        properties.insert(0, fonts)
    for attr in ("ascii", "hAnsi", "eastAsia", "cs"):
        fonts.set(qn(f"w:{attr}"), "Arial")
    if force_bold is not None:
        run.bold = force_bold


for paragraph in doc.paragraphs:
    is_heading = paragraph.style.name == "Title" or paragraph.style.name.startswith("Heading")
    for run in paragraph.runs:
        format_run(run, True if is_heading else None)
for table in doc.tables:
    for row_number, row in enumerate(table.rows):
        for cell in row.cells:
            for paragraph in cell.paragraphs:
                for run in paragraph.runs:
                    format_run(
                        run,
                        True if row_number == 0 else None,
                        "FFFFFF" if row_number == 0 else "000000",
                    )
for section in doc.sections:
    for area in (section.header, section.footer):
        for paragraph in area.paragraphs:
            for run in paragraph.runs:
                format_run(run)

doc.core_properties.title = "Documentación final validada — OpenLM"
doc.core_properties.subject = "Proyecto final de Inteligencia Artificial con resultados cuantitativos"
doc.core_properties.comments = "Actualizado con evaluación reproducible ejecutada el 10 de agosto de 2026."
doc.save(OUT)
print(OUT)
