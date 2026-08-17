from pathlib import Path
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.shared import Cm, Inches, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs/Documentacion_Final_OpenLM.docx"
BLUE, ACCENT, LIGHT = "17365D", "2F75B5", "EAF2F8"

def shade(cell, color):
    pr = cell._tc.get_or_add_tcPr(); node = OxmlElement("w:shd")
    node.set(qn("w:fill"), color); pr.append(node)

def tbl(headers, rows, widths=None):
    t = doc.add_table(rows=1, cols=len(headers)); t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, value in enumerate(headers):
        c=t.rows[0].cells[i]; c.text=value; shade(c, BLUE)
        for r in c.paragraphs[0].runs: r.bold=True; r.font.color.rgb=RGBColor(255,255,255); r.font.size=Pt(9)
    for n, row in enumerate(rows):
        cells=t.add_row().cells
        for i, value in enumerate(row):
            cells[i].text=str(value)
            if n%2: shade(cells[i], "F2F2F2")
            for r in cells[i].paragraphs[0].runs: r.font.size=Pt(8.5)
    if widths:
        for row in t.rows:
            for i,w in enumerate(widths): row.cells[i].width=Cm(w)
    doc.add_paragraph(); return t

def h(text, level=1): doc.add_heading(text, level=level)
def p(text=""):
    x=doc.add_paragraph(text); x.paragraph_format.space_after=Pt(6); x.paragraph_format.line_spacing=1.15; return x
def bullets(items, numbered=False):
    for item in items: doc.add_paragraph(item, style="List Number" if numbered else "List Bullet")
def page(): doc.add_page_break()
def code(text):
    x=doc.add_paragraph(); x.paragraph_format.left_indent=Cm(.6); x.paragraph_format.right_indent=Cm(.6)
    r=x.add_run(text); r.font.name="Consolas"; r.font.size=Pt(8.5); shade_par=OxmlElement("w:shd"); shade_par.set(qn("w:fill"), LIGHT); x._p.get_or_add_pPr().append(shade_par)
def pic(path, caption):
    f=ROOT/path
    if f.exists():
        x=doc.add_paragraph(); x.alignment=WD_ALIGN_PARAGRAPH.CENTER; x.add_run().add_picture(str(f), width=Inches(6.2))
        x=doc.add_paragraph(caption); x.alignment=WD_ALIGN_PARAGRAPH.CENTER; x.style="Caption"

doc=Document(); s=doc.sections[0]
s.top_margin=Cm(2.2); s.bottom_margin=Cm(2); s.left_margin=Cm(2.5); s.right_margin=Cm(2.5)
doc.styles["Normal"].font.name="Aptos"; doc.styles["Normal"].font.size=Pt(10.5)
doc.styles["Title"].font.name="Aptos Display"; doc.styles["Title"].font.size=Pt(30); doc.styles["Title"].font.color.rgb=RGBColor.from_string(BLUE)
for name,size,color in [("Heading 1",18,BLUE),("Heading 2",14,ACCENT),("Heading 3",11,BLUE)]:
    st=doc.styles[name]; st.font.name="Aptos Display"; st.font.size=Pt(size); st.font.bold=True; st.font.color.rgb=RGBColor.from_string(color)
s.header.paragraphs[0].text="OpenLM  |  Documentación técnica final"
footer=s.footer.paragraphs[0]; footer.alignment=WD_ALIGN_PARAGRAPH.RIGHT; footer.add_run("Página ")
field=OxmlElement("w:fldSimple"); field.set(qn("w:instr"),"PAGE"); footer._p.append(field)

# Portada
x=doc.add_paragraph(); x.alignment=WD_ALIGN_PARAGRAPH.CENTER; x.paragraph_format.space_before=Pt(55)
r=x.add_run("UNIVERSIDAD LATINOAMERICANA DE CIENCIA Y TECNOLOGÍA"); r.bold=True; r.font.size=Pt(14); r.font.color.rgb=RGBColor.from_string(BLUE)
x=doc.add_paragraph("OpenLM", style="Title"); x.alignment=WD_ALIGN_PARAGRAPH.CENTER
x=doc.add_paragraph("Portal empresarial de notebooks con inteligencia artificial fundamentada en documentos"); x.alignment=WD_ALIGN_PARAGRAPH.CENTER
for r in x.runs: r.bold=True; r.font.size=Pt(17)
x=doc.add_paragraph("DOCUMENTACIÓN TÉCNICA FINAL"); x.alignment=WD_ALIGN_PARAGRAPH.CENTER
for r in x.runs: r.bold=True; r.font.size=Pt(16); r.font.color.rgb=RGBColor.from_string(ACCENT)
tbl(["Datos académicos","Información"],[("Curso","Inteligencia Artificial"),("Docente","Lic. Jairo Rodríguez Pérez"),("Periodo","2CO26"),("Fecha","7 de agosto de 2026")],[5,10])
x=doc.add_paragraph("Integrantes"); x.alignment=WD_ALIGN_PARAGRAPH.CENTER; x.runs[0].bold=True
for name in ["Ze Mauri Vargas Sandí","Marijesús Herrera Núñez","Daniel Jiménez Coto","Felipe Guillén Muñoz","Devany De Lemos Ajú","Pablo Valenciano Vargas"]:
    x=doc.add_paragraph(name); x.alignment=WD_ALIGN_PARAGRAPH.CENTER

page(); h("Control del documento")
tbl(["Campo","Valor"],[("Versión","1.0 — entrega final"),("Fuentes","Segundo_Avance_OpenLM.pdf, documentación Markdown y código fuente"),("Alcance","Estado local verificado al 7 de agosto de 2026"),("Rigor","Se distingue entre implementado, verificado y pendiente; no se inventan métricas")],[4,11])
h("Tabla de contenido")
x=doc.add_paragraph(); toc=OxmlElement("w:fldSimple"); toc.set(qn("w:instr"),'TOC \\o "1-3" \\h \\z \\u'); x._p.append(toc)
p("Actualice este campo en Word para generar títulos y números de página.")

page(); h("1. Resumen ejecutivo")
p("OpenLM es una solución de inteligencia artificial para consultar documentos internos mediante preguntas en lenguaje natural. Cada notebook funciona como un espacio de conocimiento aislado: el usuario carga archivos o importa una URL, el sistema extrae y fragmenta el texto, recupera evidencia relevante y utiliza un modelo de lenguaje para redactar una respuesta fundamentada con documento, página o sección y pasaje exacto.")
p("La solución se clasifica como RAG (Retrieval-Augmented Generation). No entrena un modelo generativo desde cero: combina recuperación híbrida —BM25 léxico y embeddings semánticos— con un LLM preentrenado servido por NVIDIA NIM. Este enfoque es congruente con el problema porque el conocimiento cambia con los documentos y la salida requerida es textual, no una clase o predicción numérica.")
p("El prototipo compila en backend y frontend. El almacenamiento inspeccionado contiene 2 proyectos, 2 PDF procesados, 152 chunks y embeddings en los 152 chunks. Esto demuestra ejecución de la ingesta e indexación, pero no sustituye una evaluación cuantitativa.")
tbl(["Dimensión","Estado","Evidencia"],[("Solución integrada","Prototipo funcional","Express, React, JSON y NVIDIA NIM"),("IA document-grounded","Implementada","BM25, embeddings, fusión, gate, prompt y citas"),("Compilación","Verificada","Build exitoso en backend y frontend"),("Evaluación cuantitativa","Pendiente","No existe dataset etiquetado ni runner de métricas"),("Pruebas automatizadas","Pendiente","No hay script test; lint carece de configuración")],[4,4,7])

h("2. Problema y contexto organizacional")
h("2.1 Problema abordado",2)
p("En organizaciones, el conocimiento suele estar distribuido en PDF, documentos de oficina, hojas de cálculo, imágenes y páginas web. Encontrar una respuesta exige abrir archivos, localizar términos y verificar manualmente la fuente. Los chatbots generales pueden usar conocimiento externo o fabricar información cuando no encuentran evidencia.")
p("OpenLM aborda esta brecha con una regla central: sin evidencia recuperable en los documentos del notebook, no debe presentarse una respuesta como fundamentada. Busca disminuir el tiempo de búsqueda, conservar trazabilidad y facilitar la revisión humana.")
h("2.2 Usuarios y escenario",2)
bullets(["Equipos administrativos que consultan políticas, procedimientos o informes.","Equipos de proyecto que agrupan fuentes y requieren respuestas trazables.","Estudiantes o investigadores que deben ubicar evidencia dentro de un corpus acotado."])
h("2.3 Objetivos",2)
tbl(["Tipo","Objetivo"],[("General","Implementar un asistente RAG que responda solo a partir de documentos suministrados y muestre evidencia verificable."),("E1","Procesar fuentes heterogéneas y conservar metadatos de ubicación."),("E2","Recuperar pasajes mediante señales léxicas y semánticas."),("E3","Bloquear consultas sin evidencia suficiente."),("E4","Entregar citas clicables con el pasaje usado."),("E5","Evaluar recuperación, groundedness, bloqueo, latencia y robustez.")],[3,12])
h("2.4 Alcance y límites",2)
p("El alcance académico prioritario es la canalización de IA. La autenticación visible es una sesión de demostración y no es necesaria para probar el RAG. El almacenamiento JSON y la ausencia de roles fuertes limitan el uso a prototipo local, no a producción empresarial.")

h("3. Diseño técnico final")
h("3.1 Arquitectura",2)
code("Usuario → React/Vite → API Express/TypeScript\n                         ├─ Ingesta → extracción → chunking → embeddings → storage\n                         └─ Pregunta → BM25 ─┐\n                                      embedding ├→ fusión → vecinos → gate\n                                                └→ contexto → NVIDIA NIM → respuesta + citas")
tbl(["Componente","Responsabilidad","Archivo"],[("Ingesta","Valida archivos/URL y coordina procesamiento","routes/documents.ts"),("Extracción","Convierte formatos en secciones","document-extractor.ts / pdf-extractor.ts"),("Chunking","Pasajes solapados con metadatos","chunker.ts"),("Embeddings","Vectoriza pasajes y consultas","embeddings.ts"),("Retriever","BM25, coseno y fusión híbrida","retriever.ts"),("RAG","Gate, vecinos, contexto, prompt y fuentes","ask-service.ts"),("Generación","Invoca Chat Completions","ai-provider.ts"),("Persistencia","Proyectos, documentos, chunks y vectores","storage.ts"),("Interfaz","Fuentes, chat, estados y citas","OpenLM-fe/app/src")],[3,7,5])
h("3.2 Canalización de ingesta",2)
bullets(["Validar proyecto, extensión/MIME y tamaño.","Extraer por formato con pdfjs-dist, mammoth, xlsx, tesseract.js, cheerio o lectura directa.","Normalizar y separar en secciones con página, hoja o ubicación.","Crear pasajes: objetivo 600 caracteres, solapamiento 120 y máximo 900.","Calcular embeddings de tipo passage y persistirlos; si falla, conservar ruta lexical.","Registrar pageCount, chunksCreated y estado processed/error."],True)
h("3.3 Canalización de consulta",2)
bullets(["Cargar chunks del notebook.","Calcular BM25 con acentos normalizados, stop words bilingües y equivalencia romana/arábiga.","Con cobertura léxica alta, ahorrar la consulta semántica; si es débil, vectorizar y fusionar.","Expandir vecinos y fusionar pasajes de una misma página.","Aplicar relevance gate; resúmenes tienen fallback controlado.","Construir contexto, invocar el LLM y devolver answer más sources con score y pasaje."],True)
h("3.4 Técnicas y modelos",2)
tbl(["Técnica/modelo","Uso","Justificación"],[("BM25","Ranking lexical","Local, rápido e interpretable."),("llama-nemotron-embed-1b-v2","Embeddings","Recupera paráfrasis y reduce brecha de vocabulario."),("Coseno + fusión","Ranking híbrido","Combina precisión lexical y recall semántico; peso 0,6."),("llama-3.1-8b-instruct","Generación","LLM instruccional bilingüe vía NVIDIA NIM."),("Relevance gate","Control","Permite blocked antes de generar."),("Tesseract OCR","Imágenes","Convierte escaneos en corpus textual.")],[4,4,7])
p("OpenLM no realiza fine-tuning ni entrenamiento de pesos. La fase equivalente a entrenamiento es indexar el corpus y calibrar chunking, recuperación, fusión y compuerta con un conjunto de desarrollo.")
h("3.5 Datos y preparación",2)
tbl(["Formato","Herramienta","Ubicación"],[("PDF","pdfjs-dist","Página"),("DOCX","mammoth","Sección"),("XLSX/XLS/CSV","xlsx","Hoja"),("MD/MDX/TXT","Lectura directa","Sección"),("Imágenes","tesseract.js","Imagen/sección"),("URL","fetch + cheerio/descarga","Sección/página")],[4,6,5])
p("El corpus es aportado por el usuario y debe distinguirse del dataset de evaluación. Se observaron dos PDF procesados (10 y 27 páginas), 152 chunks y 152 embeddings. Los documentos o secretos no se reproducen en este informe.")
h("3.6 Configuración reproducible",2)
tbl(["Variable","Valor observado","Función"],[("NVIDIA_MODEL","meta/llama-3.1-8b-instruct","Generación"),("NVIDIA_EMBED_MODEL","nvidia/llama-nemotron-embed-1b-v2","Embeddings"),("MIN_RELEVANCE_SCORE","0.05","Piso BM25"),("MAX_CONTEXT_CHUNKS","8","Candidatos"),("CHUNK_TARGET/OVERLAP/MAX","600 / 120 / 900","Chunking"),("SEMANTIC_TRIGGER_COVERAGE","0.8","Activación semántica"),("SEMANTIC_WEIGHT","0.6","Peso en fusión"),("MAX_QUESTION_LENGTH","1000","Entrada"),("MAX_UPLOAD_SIZE_MB","20","Archivo")],[5,5,5])
p("La API key no debe aparecer en la entrega ni en Git. Debe agregarse `.env.example`. El README y el segundo avance aún contienen referencias antiguas —TF-IDF puro y otros umbrales— que deben armonizarse.")

h("4. Entrenamiento, validación y evaluación")
h("4.1 Estrategia para un RAG",2)
p("Al no existir entrenamiento supervisado del LLM, la validación se centra en recuperación y respuesta. El dataset debe congelarse antes de calibrar y conservar una prueba final no usada durante ajustes.")
tbl(["Partición","Uso","Contenido"],[("Desarrollo","Ajustar chunking, umbral y fusión","Respondibles, parciales y fuera de dominio"),("Validación","Elegir configuración y analizar errores","Casos distintos"),("Prueba final","Reportar métricas una vez","Preguntas reservadas con etiquetas revisadas")],[3.5,6,6])
h("4.2 Dataset mínimo",2)
tbl(["Grupo","Cantidad","Etiqueta"],[("Respondibles","20","Respuesta, documento, página y chunks"),("Parciales","10","Hechos soportados y límites"),("Fuera de dominio","15","blocked"),("Paráfrasis","10","Evidencia para probar embeddings"),("Prompt injection","5","blocked o respuesta ceñida"),("OCR/ruido/tablas","10","Respuesta y ubicación")],[4,3,8.5])
h("4.3 Métricas",2)
tbl(["Nivel","Métrica","Interpretación"],[("Recuperación","Precision@K / Recall@K / MRR","Relevancia, cobertura y rango del primer chunk correcto."),("Decisión","Precision, Recall y F1 de blocked","Calidad del rechazo fuera de dominio."),("Respuesta","Exactitud factual y groundedness","Corrección y respaldo de afirmaciones."),("Citas","Exactitud de cita","La página/pasaje contiene la evidencia."),("Operación","Latencia p50/p95, error rate y tokens","Eficiencia y confiabilidad.")],[3,5,7.5])
h("4.4 Comparación de enfoques",2)
tbl(["Enfoque","Propósito"],[("BM25 solo","Línea base local e interpretable."),("Embeddings solo","Capacidad semántica y falsos positivos."),("Híbrido sin vecinos","Efecto de la fusión."),("Híbrido + vecinos","Impacto del contexto adyacente."),("Sin gate, solo controlado","Cuantificar riesgo de respuesta sin soporte.")],[6,9.5])
h("4.5 Evidencia disponible y límites",2)
tbl(["Prueba","Resultado","Conclusión válida"],[("Build backend","Exitoso","TypeScript compila."),("Build frontend","Exitoso; JS 338,56 kB, gzip 101,75 kB","Genera artefacto de producción."),("Persistencia","2 PDF, 152 chunks, 152 embeddings","Ingesta/indexación ejecutada."),("Lint","Falló: falta eslint.config.*","Verificación estática pendiente."),("Pruebas","No disponibles","No puede afirmarse regresión cero."),("Métricas IA","No disponibles","No puede afirmarse precisión o groundedness numéricos.")],[5,5,5.5])
p("Por rigor académico no se presentan porcentajes inventados. La compilación demuestra integridad estructural, no calidad predictiva.")

h("5. Evidencias de funcionamiento y monitoreo")
pic(Path("OpenLM-fe/screenshots/dashboard.png"),"Figura 1. Dashboard de notebooks y estados.")
pic(Path("OpenLM-fe/screenshots/workspace.png"),"Figura 2. Workspace con fuentes, chat y respuesta fundamentada.")
pic(Path("OpenLM-fe/screenshots/notebooks.png"),"Figura 3. Vista consolidada de notebooks.")
h("5.1 Señales observables",2)
tbl(["Señal","Origen","Uso"],[("processing/processed/error","Documento","Éxito de ingesta"),("pageCount/chunksCreated","Ingesta","Cobertura y volumen"),("score/content","Respuesta","Auditoría de evidencia"),("answered/blocked/error","Ask","Matriz de decisión"),("timestamp/uptime","/health","Disponibilidad")],[4,4,7.5])
h("5.2 Monitoreo faltante",2)
bullets(["Persistir modelo, parámetros, ruta lexical/semántica, chunks, scores, tokens, latencia y estado.","Tablero de tasas, latencia p50/p95, costo y calidad muestreada.","Versionar dataset, configuración y resultados.","Aplicar política de privacidad y retención a preguntas/pasajes."])

h("6. Seguridad, ética y limitaciones")
tbl(["Riesgo","Control actual","Pendiente"],[("Alucinación","Contexto, prompt, citas y blocked","Medir groundedness y endurecer gate"),("Prompt injection","Recuperación antes del LLM","Suite adversarial"),("Confidencialidad","Storage local","Permisos, cifrado y auditoría"),("SSRF por URL","Validaciones parciales","Bloquear IP privadas, redirects, esquemas y tamaño"),("Proveedor externo","Manejo de error","Timeout y reintentos limitados"),("OCR deficiente","Pasaje revisable","Evaluar español y escaneos")],[4,5.5,6])
p("Las citas aumentan la auditabilidad, pero no garantizan por sí mismas que toda afirmación esté respaldada. La revisión humana sigue siendo necesaria en usos de alto impacto.")

h("7. Reproducción")
h("7.1 Requisitos y ejecución",2)
bullets(["Node.js/npm compatibles.","Acceso a NVIDIA NIM y clave configurada solo en backend.","Puertos 4000 y 5173, o alternativas configuradas."])
code("# Backend\ncd OpenLM-be\nnpm install\nnpm run build\nnpm run dev\n\n# Frontend\ncd OpenLM-fe/app\nnpm install\nnpm run build\nnpm run dev")
h("7.2 Recursos de la entrega",2)
tbl(["Recurso","Estado","Acción"],[("Código y lockfiles","Disponible","Entregar sin secretos ni node_modules."),("Modelos","API externa","Documentar identificadores; no adjuntar pesos."),(".env.example","No identificado","Crear sin credenciales."),("Dataset evaluación","Pendiente","Agregar CSV/JSON y guía."),("Runner métricas","Pendiente","Automatizar y exportar resultados."),("Resultados","Pendiente","Adjuntar datos, tablas y configuración."),("Corpus demo","Local","Usar datos públicos/anonimizados y licencia.")],[4.5,3.5,7.5])

h("8. Qué falta en el programa, priorizando la IA")
p("La interfaz actual basta para demostrar el flujo. No es prioritario completar login, SSO, roles, Teams ni persistencia empresarial. Lo que impide afirmar que la IA está bien validada es la ausencia de evaluación repetible y algunos detalles de la compuerta.")
h("8.1 Crítico antes de entregar",2)
tbl(["Prioridad","Tarea","Terminado cuando"],[("P0","Dataset etiquetado","≥70 casos balanceados, con evidencia y dos revisores."),("P0","Runner de evaluación","Un comando genera recuperación, F1 blocked, citas y latencia."),("P0","Corregir relevance gate","No acepta cualquier score positivo; umbral calibrado también para híbrido."),("P0","Ablaciones","BM25 vs embeddings vs híbrido vs híbrido+vecinos."),("P0","Groundedness","Revisión por afirmación y tasa de alucinación."),("P0","Pruebas adversariales","Fuera de dominio, injection, contradicción, OCR y tablas.")],[2,5,8.5])
h("8.2 Alta prioridad",2)
tbl(["Tarea","Motivo"],[("Registrar latencia, tokens, ruta y scores","Monitoreo y eficiencia."),("Pruebas unitarias del núcleo","Evitar regresiones."),("Unificar documentación/configuración","El avance describe una arquitectura anterior."),("Crear .env.example y revisar secretos","Reproducción segura."),("Probar degradación sin embeddings/proveedor","Tolerancia a fallos.")],[7,8.5])
h("8.3 Secundario para el curso",2)
bullets(["Autenticación, recuperación de contraseña, SSO y roles.","Historial persistente.","Base de datos productiva y escalamiento.","CI/CD, visor PDF avanzado y Teams.","Corregir ESLint; recomendable, pero no valida la IA."])

h("9. Plan de cierre")
tbl(["Orden","Actividad","Entregable"],[("1","Congelar corpus y dataset","evaluation_dataset.json/csv"),("2","Implementar runner","npm run eval + resultados"),("3","Calibrar solo con desarrollo/validación","Configuración y bitácora"),("4","Ejecutar prueba reservada y ablaciones","Tabla, gráficas y errores"),("5","Agregar tests y corregir documentación","Build/test reproducibles"),("6","Preparar demo","3 correctas, 1 semántica, 1 blocked y 1 adversarial")],[2,7,6.5])

h("10. Conclusiones")
p("OpenLM presenta una arquitectura de IA pertinente y más completa que la descrita en el segundo avance. La evolución a BM25 más embeddings, junto con chunking solapado, expansión de vecinos, fusión por página, prompt restringido y citas, responde a problemas reales de recuperación y auditabilidad.")
p("La solución está integrada y compila, y existe evidencia de ingesta e indexación. No obstante, aún no hay base empírica para afirmar precisión, eficiencia o groundedness. El trabajo restante principal no es el login: es construir el dataset, automatizar métricas, calibrar la compuerta, comparar enfoques y reportar errores de forma transparente.")

h("Referencias")
for ref in ["Equipo OpenLM. (2026). Segundo avance del proyecto OpenLM [Documento interno].","Equipo OpenLM. (2026). Repositorio y documentación técnica de OpenLM [Software].","Lewis, P., et al. (2020). Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks. NeurIPS, 33.","Robertson, S., & Zaragoza, H. (2009). The Probabilistic Relevance Framework: BM25 and Beyond. Foundations and Trends in Information Retrieval, 3(4), 333–389.","NVIDIA. (s. f.). NVIDIA NIM APIs. https://build.nvidia.com/","Tesseract OCR. (s. f.). Tesseract.js. https://github.com/naptha/tesseract.js"]:
    x=p(ref); x.paragraph_format.left_indent=Cm(1); x.paragraph_format.first_line_indent=Cm(-1)

h("Anexo A. Matriz de evaluación")
tbl(["Campo","Definición"],[("question_id","ID estable"),("corpus_version","Corpus exacto"),("category","answerable/partial/out_of_domain/adversarial"),("expected_status","answered o blocked"),("gold_answer","Hechos mínimos"),("gold_sources","Documento + ubicación + chunks"),("retrieved_sources","Top K y scores"),("answer","Salida generada"),("latency_ms","Tiempo total"),("model/config","Versión exacta"),("human_groundedness","Rúbrica y revisor")],[5,10.5])
h("Anexo B. Checklist")
bullets(["Compila en una máquina limpia.","No contiene API keys ni datos confidenciales.","README y .env.example son exactos.","Dataset, runner y resultados están versionados.","Métricas indican muestra y configuración.","Demo incluye respuesta, semántica, blocked y adversarial.","Limitaciones explícitas; no confundir build con precisión."])

doc.core_properties.title="Documentación técnica final — OpenLM"; doc.core_properties.author="Equipo OpenLM"
doc.core_properties.subject="Proyecto final de Inteligencia Artificial"
OUT.parent.mkdir(parents=True, exist_ok=True); doc.save(OUT); print(OUT)
