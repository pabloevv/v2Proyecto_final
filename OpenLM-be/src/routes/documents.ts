import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { v4 as uuidv4 } from "uuid";
import {
  ensureProjectStorage,
  updateDocument,
  getProjectById,
  getDocumentsByProject,
  createDocument,
  deleteDocument,
  getDocumentById,
  saveChunks,
  deleteChunksByDocument,
  getProjectUploadPath,
  getProjectUploadsDir,
  resolveStoredFilePath,
  DocumentRecord,
} from "../services/storage";
import { chunkDocument } from "../services/chunker";
import { embeddingsEnabled, embedPassages } from "../services/embeddings";
import { ChunkRecord } from "../services/storage";
import {
  detectDocumentKind,
  extractDocumentFromFile,
  fetchUrlDocument,
  getAcceptedUploadExtensions,
  getAcceptedUploadMimeTypes,
} from "../services/document-extractor";

export const documentsRouter = Router();

const MAX_UPLOAD_SIZE_MB = parseInt(process.env.MAX_UPLOAD_SIZE_MB || "20", 10);

function getParam(req: Request, key: string): string {
  const value = req.params[key];
  return Array.isArray(value) ? value[0] || "" : value || "";
}

// multer/busboy decodes multipart filenames as latin1, mangling accents
// (e.g. "documentación.pdf" -> "documentaciÃ³n.pdf"). Re-decode to UTF-8.
function decodeUploadName(originalname: string): string {
  return Buffer.from(originalname, "latin1").toString("utf8");
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, _file, cb) => {
    try {
      const projectId = getParam(req as Request, "projectId");
      if (!projectId) {
        cb(new Error("Project ID is required for uploads"), "");
        return;
      }
      await ensureProjectStorage(projectId);
      cb(null, getProjectUploadsDir(projectId));
    } catch (error) {
      cb(
        error instanceof Error
          ? error
          : new Error("Failed to prepare project storage"),
        ""
      );
    }
  },
  filename: (_req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_UPLOAD_SIZE_MB * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const kind = detectDocumentKind({
      originalName: file.originalname,
      mimeType: file.mimetype,
    });
    if (kind) {
      cb(null, true);
    } else {
      cb(
        new Error(
          `Unsupported file type. Accepted formats: ${getAcceptedUploadExtensions().join(", ")}`
        )
      );
    }
  },
});

// GET /api/projects/:projectId/documents — list documents
documentsRouter.get(
  "/:projectId/documents",
  async (req: Request, res: Response) => {
    try {
      const projectId = getParam(req, "projectId");

      const project = await getProjectById(projectId);
      if (!project) {
        res.status(404).json({
          status: "error",
          message: "Project not found",
        });
        return;
      }

      await ensureProjectStorage(projectId);

      const documents = await getDocumentsByProject(projectId);
      res.json(documents);
    } catch (error) {
      console.error("Error listing documents:", error);
      res.status(500).json({
        status: "error",
        message: "Failed to list documents",
      });
    }
  }
);

// POST /api/projects/:projectId/documents/url — import a web page or supported remote file
documentsRouter.post(
  "/:projectId/documents/url",
  async (req: Request, res: Response) => {
    try {
      const projectId = getParam(req, "projectId");
      const { url } = req.body as { url?: string };

      const project = await getProjectById(projectId);
      if (!project) {
        res.status(404).json({
          status: "error",
          message: "Project not found",
        });
        return;
      }

      if (!url || typeof url !== "string" || url.trim().length === 0) {
        res.status(400).json({
          status: "error",
          message: "A URL is required",
        });
        return;
      }

      const remote = await fetchUrlDocument(url.trim());
      if (
        (remote.mode === "download" && remote.kind === "image") ||
        (remote.mode === "text" && remote.extraction.kind === "image")
      ) {
        const ok = await ensureImageLimit(projectId);
        if (!ok) {
          res.status(400).json({
            status: "error",
            message: "Each notebook can contain at most 3 images.",
          });
          return;
        }
      }

      let extractionResult: Awaited<ReturnType<typeof extractDocumentFromFile>>;
      let mimeType: string;
      let kind: DocumentRecord["kind"];
      let originalName: string;
      let storedFilename: string | undefined;

      if (remote.mode === "download") {
        const storedName = `${uuidv4()}${path.extname(remote.originalName)}`;
        await fs.writeFile(getProjectUploadPath(projectId, storedName), remote.buffer);
        storedFilename = storedName;
        originalName = remote.originalName;
        mimeType = remote.mimeType;
        kind = remote.kind;
        extractionResult = await extractDocumentFromFile(
          getProjectUploadPath(projectId, storedName),
          remote.originalName,
          remote.mimeType
        );
      } else {
        originalName = remote.originalName;
        mimeType = remote.extraction.mimeType;
        kind = remote.extraction.kind;
        extractionResult = remote.extraction;
      }

      const documentId = uuidv4();
      const doc: DocumentRecord = {
        id: documentId,
        projectId,
        name: originalName,
        originalName,
        pageCount: 0,
        chunksCreated: 0,
        status: "processing",
        createdAt: new Date().toISOString(),
        kind,
        mimeType,
        sourceUrl: url.trim(),
        storedFilename,
      };
      await createDocument(doc);

      try {
        const chunks = chunkDocument({
          documentId,
          projectId,
          extractionResult,
        });

        await attachEmbeddings(chunks);
        await saveChunks(chunks);
        await updateDocument(documentId, {
          pageCount: extractionResult.pageCount,
          chunksCreated: chunks.length,
          status: "processed",
        });

        res.status(201).json({
          documentId,
          name: originalName,
          pageCount: extractionResult.pageCount,
          status: "processed",
          chunksCreated: chunks.length,
          kind,
          mimeType,
          sourceUrl: url.trim(),
        });
      } catch (processingError) {
        console.error("Error processing URL document:", processingError);
        await updateDocument(documentId, { status: "error" });

        res.status(500).json({
          status: "error",
          message: "Failed to process URL document",
        });
      }
    } catch (error) {
      console.error("Error importing URL document:", error);
      res.status(500).json({
        status: "error",
        message:
          error instanceof Error
            ? error.message
            : "Failed to import URL document",
      });
    }
  }
);

// POST /api/projects/:projectId/documents — upload document
documentsRouter.post(
  "/:projectId/documents",
  upload.single("file"),
  async (req: Request, res: Response) => {
    try {
      const projectId = getParam(req, "projectId");

      const project = await getProjectById(projectId);
      if (!project) {
        res.status(404).json({
          status: "error",
          message: "Project not found",
        });
        return;
      }

      await ensureProjectStorage(projectId);

      if (!req.file) {
        res.status(400).json({
          status: "error",
          message: "No file uploaded.",
        });
        return;
      }

      const originalName = decodeUploadName(req.file.originalname);

      const kind = detectDocumentKind({
        originalName,
        mimeType: req.file.mimetype,
      });
      if (!kind) {
        res.status(400).json({
          status: "error",
          message: `Unsupported file type. Accepted MIME types: ${getAcceptedUploadMimeTypes().join(", ")}`,
        });
        return;
      }

      if (kind === "image") {
        const ok = await ensureImageLimit(projectId);
        if (!ok) {
          res.status(400).json({
            status: "error",
            message: "Each notebook can contain at most 3 images.",
          });
          return;
        }
      }

      const documentId = uuidv4();
      const filePath = req.file.path;

      // Create initial document record
      const doc: DocumentRecord = {
        id: documentId,
        projectId,
        name: originalName,
        originalName,
        pageCount: 0,
        chunksCreated: 0,
        status: "processing",
        createdAt: new Date().toISOString(),
        kind,
        mimeType: req.file.mimetype,
        storedFilename: path.basename(filePath),
      };
      await createDocument(doc);

      try {
        console.log(`📄 Extracting text from: ${originalName}`);
        const extractionResult = await extractDocumentFromFile(
          filePath,
          originalName,
          req.file.mimetype
        );

        console.log(`✂️  Chunking document into pieces...`);
        const chunks = chunkDocument({
          documentId,
          projectId,
          extractionResult,
        });

        // Compute semantic embeddings, then save chunks
        await attachEmbeddings(chunks);
        await saveChunks(chunks);

        // Update document record
        await updateDocument(documentId, {
          pageCount: extractionResult.pageCount,
          chunksCreated: chunks.length,
          status: "processed",
        });

        console.log(
          `✅ Processed ${originalName}: ${extractionResult.pageCount} sections, ${chunks.length} chunks`
        );

        res.status(201).json({
          documentId,
          name: originalName,
          pageCount: extractionResult.pageCount,
          status: "processed",
          chunksCreated: chunks.length,
          kind,
          mimeType: req.file.mimetype,
        });
      } catch (processingError) {
        console.error("Error processing document:", processingError);
        await updateDocument(documentId, { status: "error" });

        res.status(500).json({
          status: "error",
          message: "Failed to process document",
        });
      }
    } catch (error) {
      console.error("Error uploading document:", error);
      res.status(500).json({
        status: "error",
        message:
          error instanceof Error ? error.message : "Failed to upload document",
      });
    }
  }
);

// PUT /api/projects/:projectId/documents/:documentId — rename a document
documentsRouter.put(
  "/:projectId/documents/:documentId",
  async (req: Request, res: Response) => {
    try {
      const projectId = getParam(req, "projectId");
      const documentId = getParam(req, "documentId");
      const { name } = req.body as { name?: string };

      if (!name || typeof name !== "string" || name.trim().length === 0) {
        res
          .status(400)
          .json({ status: "error", message: "Document name cannot be empty" });
        return;
      }

      const doc = await getDocumentById(documentId);
      if (!doc || doc.projectId !== projectId) {
        res
          .status(404)
          .json({ status: "error", message: "Document not found" });
        return;
      }

      const updated = await updateDocument(documentId, { name: name.trim() });
      res.json(updated);
    } catch (error) {
      console.error("Error renaming document:", error);
      res
        .status(500)
        .json({ status: "error", message: "Failed to rename document" });
    }
  }
);

// GET /api/projects/:projectId/documents/:documentId/file — serve the original
// stored file so the UI can open it (e.g. PDF at #page=N) without re-uploading.
documentsRouter.get(
  "/:projectId/documents/:documentId/file",
  async (req: Request, res: Response) => {
    try {
      const projectId = getParam(req, "projectId");
      const documentId = getParam(req, "documentId");

      const doc = await getDocumentById(documentId);
      if (!doc || doc.projectId !== projectId || !doc.storedFilename) {
        res
          .status(404)
          .json({ status: "error", message: "File not available" });
        return;
      }

      const absPath = await resolveStoredFilePath(projectId, doc.storedFilename);
      if (!absPath) {
        res
          .status(404)
          .json({ status: "error", message: "Stored file not found on disk" });
        return;
      }
      if (doc.mimeType) res.type(doc.mimeType);
      res.setHeader(
        "Content-Disposition",
        `inline; filename*=UTF-8''${encodeURIComponent(doc.name)}`
      );
      res.sendFile(absPath, (err) => {
        if (err && !res.headersSent) {
          res.status(404).json({ status: "error", message: "File not found" });
        }
      });
    } catch (error) {
      console.error("Error serving document file:", error);
      if (!res.headersSent) {
        res
          .status(500)
          .json({ status: "error", message: "Failed to serve file" });
      }
    }
  }
);

// DELETE /api/projects/:projectId/documents/:documentId — delete document
documentsRouter.delete(
  "/:projectId/documents/:documentId",
  async (req: Request, res: Response) => {
    try {
      const projectId = getParam(req, "projectId");
      const documentId = getParam(req, "documentId");

      const project = await getProjectById(projectId);
      if (!project) {
        res.status(404).json({
          status: "error",
          message: "Project not found",
        });
        return;
      }

      const doc = await getDocumentById(documentId);
      if (!doc || doc.projectId !== projectId) {
        res.status(404).json({
          status: "error",
          message: "Document not found",
        });
        return;
      }

      // Delete chunks and document
      await deleteChunksByDocument(documentId);
      await deleteDocument(documentId);
      if (doc.storedFilename) {
        try {
          await fs.unlink(getProjectUploadPath(projectId, doc.storedFilename));
        } catch {
          // Ignore missing files from older records.
        }
      }

      res.json({
        status: "ok",
        message: "Document deleted successfully",
      });
    } catch (error) {
      console.error("Error deleting document:", error);
      res.status(500).json({
        status: "error",
        message: "Failed to delete document",
      });
    }
  }
);

/**
 * Compute semantic embeddings for freshly created chunks and attach them
 * in place. One-time cost per upload; failures are non-fatal — chunks are
 * still stored and retrieval degrades to keyword-only for this document.
 */
async function attachEmbeddings(chunks: ChunkRecord[]): Promise<void> {
  if (!embeddingsEnabled() || chunks.length === 0) return;
  try {
    const vectors = await embedPassages(chunks.map((c) => c.content));
    chunks.forEach((chunk, i) => {
      if (vectors[i]) chunk.embedding = vectors[i];
    });
    console.log(`🧠 Embedded ${chunks.length} chunks`);
  } catch (error) {
    console.error("Embedding failed (chunks stored without vectors):", error);
  }
}

async function ensureImageLimit(projectId: string): Promise<boolean> {
  const documents = await getDocumentsByProject(projectId);
  const imageCount = documents.filter((doc) => doc.kind === "image").length;
  return imageCount < 3;
}
