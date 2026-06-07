import { Router, Request, Response } from "express";
import { getProjectById } from "../services/storage";
import { askQuestion } from "../services/ask-service";

export const askRouter = Router();

const MAX_QUESTION_LENGTH = parseInt(
  process.env.MAX_QUESTION_LENGTH || "1000",
  10
);

function getParam(req: Request, key: string): string {
  const value = req.params[key];
  return Array.isArray(value) ? value[0] || "" : value || "";
}

// POST /api/projects/:projectId/ask
askRouter.post("/:projectId/ask", async (req: Request, res: Response) => {
  try {
    const projectId = getParam(req, "projectId");
    const { question } = req.body;

    // Validate project exists
    const project = await getProjectById(projectId);
    if (!project) {
      res.status(404).json({
        status: "error",
        message: "Project not found",
      });
      return;
    }

    // Validate question
    if (!question || typeof question !== "string" || question.trim().length === 0) {
      res.status(400).json({
        status: "error",
        message: "Question is required",
      });
      return;
    }

    if (question.length > MAX_QUESTION_LENGTH) {
      res.status(400).json({
        status: "error",
        message: `Question is too long. Maximum length is ${MAX_QUESTION_LENGTH} characters.`,
      });
      return;
    }

    console.log(`❓ Question for project "${project.name}": ${question.substring(0, 100)}...`);

    const result = await askQuestion(projectId, question.trim());

    res.json(result);
  } catch (error) {
    console.error("Error processing question:", error);
    res.status(500).json({
      status: "error",
      message: "Failed to process question",
    });
  }
});
