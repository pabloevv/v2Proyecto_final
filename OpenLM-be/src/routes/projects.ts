import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import {
  getProjects,
  getProjectById,
  createProject,
  ProjectRecord,
} from "../services/storage";

export const projectsRouter = Router();

// GET /api/projects — list all projects
projectsRouter.get("/", async (_req: Request, res: Response) => {
  try {
    const projects = await getProjects();
    res.json(projects);
  } catch (error) {
    console.error("Error listing projects:", error);
    res.status(500).json({ status: "error", message: "Failed to list projects" });
  }
});

// POST /api/projects — create a new project
projectsRouter.post("/", async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;

    if (!name || typeof name !== "string" || name.trim().length === 0) {
      res.status(400).json({
        status: "error",
        message: "Project name is required",
      });
      return;
    }

    const now = new Date().toISOString();
    const project: ProjectRecord = {
      id: uuidv4(),
      name: name.trim(),
      description: description?.trim() || "",
      createdAt: now,
      updatedAt: now,
    };

    await createProject(project);
    res.status(201).json(project);
  } catch (error) {
    console.error("Error creating project:", error);
    res.status(500).json({ status: "error", message: "Failed to create project" });
  }
});

// GET /api/projects/:projectId — get single project
projectsRouter.get("/:projectId", async (req: Request, res: Response) => {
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

    res.json(project);
  } catch (error) {
    console.error("Error getting project:", error);
    res.status(500).json({ status: "error", message: "Failed to get project" });
  }
});
