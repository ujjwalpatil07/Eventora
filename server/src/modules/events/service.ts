import { HttpError } from "../../middleware/errors.js";
import { Event } from "./event.js";
import type { CreateEvent, EditEvent, Filters } from "./schemas.js";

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
const chronological = { dateTime: 1, _id: 1 } as const;
function literal(value: string) {
  return new RegExp(value.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&"), "i");
}

export function upcoming({
  name,
  venue,
  category,
  from,
  to,
  minPricePaise,
  maxPricePaise,
}: Filters = {}) {
  const query = Event.find({
    deletedAt: null,
    dateTime: {
      $gt: new Date(),
      ...(from && { $gte: from }),
      ...(to && { $lte: to }),
    },
  });
  if (name) query.where("name").regex(literal(name));
  if (venue) query.where("venue").regex(literal(venue));
  if (category) query.where("category").equals(category);

  if (minPricePaise !== undefined)
    query.where("ticketPricePaise").gte(minPricePaise);
  if (maxPricePaise !== undefined)
    query.where("ticketPricePaise").lte(maxPricePaise);
  return query.sort(chronological);
}
export function adminEvents() {
  return Event.find({ deletedAt: null }).sort(chronological);
}
function notFound() {
  return new HttpError(404, "NOT_FOUND", "Event not found");
}

export async function updateEvent(id: string, details: EditEvent) {
  const active = { _id: id, deletedAt: null };
  // A past start can be retained, never introduced by an edit.
  const started = details.dateTime.getTime() <= Date.now();
  const updated = await Event.findOneAndUpdate(
    { ...active, ...(started && { dateTime: details.dateTime }) },
    { $set: details },
    { returnDocument: "after", runValidators: true },
  ).catch(handleWriteError);
  if (updated) return updated;
  if (started && (await Event.exists(active)))
    throw new HttpError(
      400,
      "INVALID_INPUT",
      "A changed start time must be in the future",
    );
  throw notFound();
}
export async function deleteEvent(id: string) {
  const deleted = await Event.findOneAndUpdate(
    { _id: id, deletedAt: null },
    { $set: { deletedAt: new Date() } },
    { returnDocument: "after" },
  );
  if (!deleted) throw notFound();
  return deleted;
}
export async function addSeats(id: string, seats: number) {
  const active = { _id: id, deletedAt: null };
  // Check the bound in the same write as the increment so concurrent requests cannot overflow.
  const updated = await Event.findOneAndUpdate(
    { ...active, availableSeats: { $lte: Number.MAX_SAFE_INTEGER - seats } },
    { $inc: { availableSeats: seats } },
    { returnDocument: "after" },
  );
  if (updated) return updated;
  if (!(await Event.exists(active))) throw notFound();
  throw new HttpError(
    409,
    "CAPACITY_OVERFLOW",
    "Seat count would exceed the safe integer limit",
  );
}
