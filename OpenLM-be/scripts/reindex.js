// Rebuild chunks (and embeddings) for documents already ingested, so existing
// notebooks benefit from the newer passage-level chunking + semantic search
// without re-uploading. Safe to re-run; it replaces a document's chunks in place.
//
// Usage:
//   node scripts/reindex.js                 # all documents
//   node scripts/reindex.js <projectId>     # only that project
//
// Run `npm run build` first (this uses the compiled ./dist services).
require("dotenv").config();
const fs = require("fs");
const path = require("path");

const { extractDocumentFromFile } = require("../dist/services/document-extractor.js");
const { chunkDocument } = require("../dist/services/chunker.js");
const { embeddingsEnabled, embedPassages } = require("../dist/services/embeddings.js");
const { resolveStoredFilePath } = require("../dist/services/storage.js");

const DB_PATH = path.resolve(process.cwd(), "storage", "db.json");

async function main() {
  const projectFilter = process.argv[2];
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));

  const docs = db.documents.filter(
    (d) => !projectFilter || d.projectId === projectFilter
  );
  if (docs.length === 0) {
    console.log("No matching documents.");
    return;
  }

  console.log(
    `Reindexing ${docs.length} document(s). Embeddings ${
      embeddingsEnabled() ? "ON (" + (process.env.NVIDIA_EMBED_MODEL || "default") + ")" : "OFF"
    }`
  );

  for (const doc of docs) {
    if (!doc.storedFilename) {
      console.log(`- SKIP "${doc.name}" (no stored file)`);
      continue;
    }
    const filePath = await resolveStoredFilePath(doc.projectId, doc.storedFilename);
    if (!filePath) {
      console.log(`- SKIP "${doc.name}" (file missing on disk)`);
      continue;
    }

    try {
      const extraction = await extractDocumentFromFile(
        filePath,
        doc.originalName || doc.name,
        doc.mimeType
      );
      const chunks = chunkDocument({
        documentId: doc.id,
        projectId: doc.projectId,
        extractionResult: extraction,
      });

      if (embeddingsEnabled() && chunks.length > 0) {
        const vectors = await embedPassages(chunks.map((c) => c.content));
        chunks.forEach((c, i) => {
          if (vectors[i]) c.embedding = vectors[i];
        });
      }

      // Replace this document's chunks in place.
      db.chunks = db.chunks.filter((c) => c.documentId !== doc.id);
      db.chunks.push(...chunks);
      doc.pageCount = extraction.pageCount;
      doc.chunksCreated = chunks.length;
      doc.status = "processed";

      console.log(
        `- OK   "${doc.name}": ${extraction.pageCount} pages -> ${chunks.length} chunks${
          chunks[0]?.embedding ? " (+embeddings)" : ""
        }`
      );
    } catch (err) {
      console.error(`- FAIL "${doc.name}":`, err.message);
    }
  }

  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  console.log("Done. db.json updated.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
