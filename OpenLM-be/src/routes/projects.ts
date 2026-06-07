import { Router, Request, Response } from "express";
import { v4 as uuidv4 } from "uuid";
import {
  ensureProjectStorage,
  getProjects,
  getProjectById,
  createProject,
  updateProject,
  ProjectRecord,
} from "../services/storage";

export const projectsRouter = Router();

function getParam(req: Request, key: string): string {
  const value = req.params[key];
  return Array.isArray(value) ? value[0] || "" : value || "";
}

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
    await ensureProjectStorage(project.id);
    res.status(201).json(project);
  } catch (error) {
    console.error("Error creating project:", error);
    res.status(500).json({ status: "error", message: "Failed to create project" });
  }
});

// PUT /api/projects/:projectId — rename / update a project
projectsRouter.put("/:projectId", async (req: Request, res: Response) => {
  try {
    const projectId = getParam(req, "projectId");
    const { name, description } = req.body as {
      name?: string;
      description?: string;
    };

    const updates: { name?: string; description?: string } = {};
    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length === 0) {
        res.status(400).json({
          status: "error",
          message: "Project name cannot be empty",
        });
        return;
      }
      updates.name = name.trim();
    }
    if (description !== undefined) {
      updates.description =
        typeof description === "string" ? description.trim() : "";
    }

    const updated = await updateProject(projectId, updates);
    if (!updated) {
      res.status(404).json({ status: "error", message: "Project not found" });
      return;
    }

    res.json(updated);
  } catch (error) {
    console.error("Error updating project:", error);
    res.status(500).json({ status: "error", message: "Failed to update project" });
  }
});

// GET /api/projects/:projectId — get single project
projectsRouter.get("/:projectId", async (req: Request, res: Response) => {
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

    res.json(project);
  } catch (error) {
    console.error("Error getting project:", error);
    res.status(500).json({ status: "error", message: "Failed to get project" });
  }
});
