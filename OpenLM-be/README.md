# OpenLM — Backend

API en Express + TypeScript para el portal de notebooks OpenLM. Gestiona la ingesta de documentos,
la recuperación local, la compuerta de relevancia y las llamadas a la IA. Consulta el
[README raíz](../README.md) para la visión completa y [IA y reglas](IA_Y_REGLAS.md) para la lógica
del asistente.

## Ejecutar

```bash
npm install
# crea .env (ver README raíz → Configuración); define al menos NVIDIA_API_KEY
npm run dev      # tsx watch → http://localhost:4000
```

| Script | Acción |
|---|---|
| `npm run dev` | Arranca con `tsx watch` (recarga en caliente). |
| `npm start` | Arranca una vez con `tsx` (sin watch). |
| `npm run build` | Verifica tipos / compila con `tsc`. |

> El `.env` solo se lee al arrancar — reinicia tras editarlo.

## Estructura

```text
src/
  index.ts                  Arranque, CORS, montaje de rutas
  routes/
    health.ts
    projects.ts             listar/crear/obtener/renombrar proyectos
    documents.ts            subir, importar URL, renombrar, servir archivo, borrar
    ask.ts                  endpoint de preguntas
    profile.ts              leer/guardar nombre visible
  services/
    storage.ts              lectura/escritura de db.json + resolución de rutas de archivos
    document-extractor.ts   PDF/DOCX/XLSX/MD/TXT/imagen(OCR)/URL → texto
    chunker.ts              texto → fragmentos con metadatos de página
    retriever.ts            puntuación TF-IDF + fallback de resumen
    ask-service.ts          orquestación + compuerta de relevancia + fuentes
    ai-provider.ts          cliente NVIDIA NIM (compatible con OpenAI)
storage/                    datos en ejecución (db.json, archivos subidos) — git-ignored
scripts/                    scripts de mantenimiento puntuales
```

## Notas

- **Almacenamiento** en JSON local (`storage/db.json`) más los archivos originales en disco. Sin
  servidor de base de datos.
- **Compuerta de relevancia**: el proveedor de IA *no* se llama salvo que los fragmentos superen
  `MIN_RELEVANCE_SCORE`. Es la protección principal contra respuestas fuera de tema e inyección de
  prompts — el prompt del sistema es solo una segunda capa.
- **Reglas de IA**: la documentación detallada está en [IA y reglas](IA_Y_REGLAS.md), con versión
  en inglés en [AI and rules](AI_AND_RULES.md).
- Las **subidas** se guardan por proyecto en `storage/projects/<id>/uploads/`; la ruta de archivo
  también resuelve la ubicación global heredada `storage/uploads/`.
