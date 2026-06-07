import { Router, Request, Response } from "express";
import { getProfileByEmail, upsertProfile } from "../services/storage";

export const profileRouter = Router();

// GET /api/profile?email=... — fetch a stored profile
profileRouter.get("/", async (req: Request, res: Response) => {
  try {
    const email = String(req.query.email || "").trim();
    if (!email) {
      res.status(400).json({ status: "error", message: "email is required" });
      return;
    }
    const profile = await getProfileByEmail(email);
    if (!profile) {
      res.status(404).json({ status: "error", message: "Profile not found" });
      return;
    }
    res.json(profile);
  } catch (error) {
    console.error("Error reading profile:", error);
    res.status(500).json({ status: "error", message: "Failed to read profile" });
  }
});

// PUT /api/profile — create or update a profile (e.g. change display name)
profileRouter.put("/", async (req: Request, res: Response) => {
  try {
    const { email, name } = req.body as { email?: string; name?: string };

    if (!email || typeof email !== "string" || email.trim().length === 0) {
      res.status(400).json({ status: "error", message: "email is required" });
      return;
    }
    if (!name || typeof name !== "string" || name.trim().length === 0) {
      res.status(400).json({ status: "error", message: "name cannot be empty" });
      return;
    }

    const profile = await upsertProfile(email, name);
    res.json(profile);
  } catch (error) {
    console.error("Error updating profile:", error);
    res.status(500).json({ status: "error", message: "Failed to update profile" });
  }
});
