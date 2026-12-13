import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

export const handleError: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  next,
) => {
  if (res.headersSent) return next(error);

  if (error instanceof ZodError)
    error = new HttpError(400, "INVALID_INPUT", "Invalid request");
  if (error instanceof HttpError) {
    res
      .status(error.status)
      .json({ error: { code: error.code, message: error.message } });
    return;
  }
  const type =
    error instanceof Error && "type" in error ? error.type : undefined;
  if (type === "entity.parse.failed") {
    res.status(400).json({
      error: { code: "INVALID_INPUT", message: "Invalid request body" },
    });
  } else if (type === "entity.too.large") {
    res.status(413).json({
      error: { code: "PAYLOAD_TOO_LARGE", message: "Request body too large" },
    });
  } else {
    res.status(500).json({
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    });
  }
};
