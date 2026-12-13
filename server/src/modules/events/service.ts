import { HttpError } from "../../middleware/errors.js";
import { Event } from "./event.js";
import type { CreateEvent } from "./schemas.js";

function handleWriteError(error: unknown): never {
  if (error instanceof Error && "code" in error && error.code === 11000) {
    throw new HttpError(
      409,
      "EVENT_CODE_TAKEN",
      "Event code is already in use",
    );
  }
  throw error;
}

export function createEvent(input: CreateEvent) {
  return Event.create(input).catch(handleWriteError);
}
