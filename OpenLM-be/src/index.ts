import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import path from "path";
import { healthRouter } from "./routes/health";
import { projectsRouter } from "./routes/projects";
import { documentsRouter } from "./routes/documents";
import { askRouter } from "./routes/ask";
import { initStorage } from "./services/storage";

const app = express();
const PORT = parseInt(process.env.PORT || "4000", 10);
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

// CORS
app.use(
  cors({
    origin: FRONTEND_URL,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Body parsing
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/health", healthRouter);
app.use("/api/projects", projectsRouter);
app.use("/api/projects", documentsRouter);
app.use("/api/projects", askRouter);

// Global error handler
app.use(
  (
    err: Error,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error("Unhandled error:", err);
    res.status(500).json({ status: "error", message: "Internal server error" });
  }
);

// Initialize storage and start server
async function main() {
  try {
    await initStorage();
    app.listen(PORT, () => {
      console.log(`✅ OpenLM backend running on http://localhost:${PORT}`);
      console.log(`🌐 CORS enabled for ${FRONTEND_URL}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

main();
