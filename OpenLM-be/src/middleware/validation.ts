import { Request, Response, NextFunction } from "express";

/**
 * Validates that required fields are present in the request body.
 */
export function requireFields(...fields: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const missing: string[] = [];

    for (const field of fields) {
      if (
        req.body[field] === undefined ||
        req.body[field] === null ||
        (typeof req.body[field] === "string" && req.body[field].trim() === "")
      ) {
        missing.push(field);
      }
    }

    if (missing.length > 0) {
      res.status(400).json({
        status: "error",
        message: `Missing required fields: ${missing.join(", ")}`,
      });
      return;
    }

    next();
  };
}

/**
 * Validates that the request content type is JSON.
 */
export function requireJson(req: Request, res: Response, next: NextFunction) {
  if (!req.is("application/json")) {
    res.status(415).json({
      status: "error",
      message: "Content-Type must be application/json",
    });
    return;
  }
  next();
}

/**
 * Validates a string parameter doesn't exceed a maximum length.
 */
export function maxLength(field: string, max: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const value = req.body[field];
    if (typeof value === "string" && value.length > max) {
      res.status(400).json({
        status: "error",
        message: `Field "${field}" exceeds maximum length of ${max} characters`,
      });
      return;
    }
    next();
  };
}

/**
 * Validates that a UUID param is a valid format.
 */
export function validateUuidParam(paramName: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const value = req.params[paramName];
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

    if (typeof value !== "string" || !uuidRegex.test(value)) {
      res.status(400).json({
        status: "error",
        message: `Invalid ${paramName} format`,
      });
      return;
    }

    next();
  };
}
