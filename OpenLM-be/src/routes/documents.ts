import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs/promises";
import { v4 as uuidv4 } from "uuid";
import {
  getProjectById,
  getDocumentsByProject,
  createDocument,
  deleteDocument,
  getDocumentById,
  saveChunks,
  deleteChunksByDocument,
  getUploadsDir,
  DocumentRecord,
} from "../services/storage";
import { extractTextFromPdf } from "../services/pdf-extractor";
import { chunkDocument } from "../services/chunker";

export const documentsRouter = Router();

const MAX_UPLOAD_SIZE_MB = parseInt(process.env.MAX_UPLOAD_SIZE_MB || "20", 10);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, getUploadsDir());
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
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"));
    }
  },
});

// GET /api/projects/:projectId/documents — list documents
documentsRouter.get(
  "/:projectId/documents",
  async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;

      const project = await getProjectById(projectId);
      if (!project) {
        res.status(404).json({
          status: "error",
          message: "Project not found",
        });
        return;
      }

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

// POST /api/projects/:projectId/documents — upload document
documentsRouter.post(
  "/:projectId/documents",
  upload.single("file"),
  async (req: Request, res: Response) => {
    try {
      const { projectId } = req.params;

      const project = await getProjectById(projectId);
      if (!project) {
        res.status(404).json({
          status: "error",
          message: "Project not found",
        });
        return;
      }

      if (!req.file) {
        res.status(400).json({
          status: "error",
          message: "No file uploaded. Please upload a PDF file.",
        });
        return;
      }

      const documentId = uuidv4();
      const filePath = req.file.path;

      // Create initial document record
      const doc: DocumentRecord = {
        id: documentId,
        projectId,
        name: req.file.originalname,
        originalName: req.file.originalname,
        pageCount: 0,
        chunksCreated: 0,
        status: "processing",
        createdAt: new Date().toISOString(),
      };
      await createDocument(doc);

      try {
        // Extract text from PDF
        console.log(`📄 Extracting text from: ${req.file.originalname}`);
        const extractionResult = await extractTextFromPdf(filePath);

        // Chunk the text
        console.log(`✂️  Chunking document into pieces...`);
        const chunks = chunkDocument({
          documentId,
          projectId,
          extractionResult,
        });

        // Save chunks
        await saveChunks(chunks);

        // Update document record
        const { updateDocument } = await import("../services/storage");
        await updateDocument(documentId, {
          pageCount: extractionResult.pageCount,
          chunksCreated: chunks.length,
          status: "processed",
        });

        console.log(
          `✅ Processed ${req.file.originalname}: ${extractionResult.pageCount} pages, ${chunks.length} chunks`
        );

        res.status(201).json({
          documentId,
          name: req.file.originalname,
          pageCount: extractionResult.pageCount,
          status: "processed",
          chunksCreated: chunks.length,
        });
      } catch (processingError) {
        console.error("Error processing PDF:", processingError);
        const { updateDocument } = await import("../services/storage");
        await updateDocument(documentId, { status: "error" });

        res.status(500).json({
          status: "error",
          message: "Failed to process PDF file",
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

// DELETE /api/projects/:projectId/documents/:documentId — delete document
documentsRouter.delete(
  "/:projectId/documents/:documentId",
  async (req: Request, res: Response) => {
    try {
      const { projectId, documentId } = req.params;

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
