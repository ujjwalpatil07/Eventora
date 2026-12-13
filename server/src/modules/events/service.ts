import { HttpError } from "../../middleware/errors.js";
import { Event } from "./event.js";
import type { CreateEvent, Filters } from "./schemas.js";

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
