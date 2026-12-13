import mongoose, { type ClientSession } from "mongoose";
import { Booking } from "../bookings/booking.js";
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

// Booking and cancellation also write this event. A conflicting commit forces
// the transaction to retry the booking checks against a fresh snapshot.
async function ensureUnlocked(id: string, session: ClientSession) {
  const confirmed = await Booking.exists({
    eventId: id,
    status: "confirmed",
  }).session(session);
  if (confirmed)
    throw new HttpError(
      409,
      "EVENT_LOCKED",
      "Confirmed bookings prevent this change",
    );
}

export function updateEvent(id: string, details: EditEvent) {
  return mongoose.connection
    .transaction(async (session) => {
      const active = { _id: id, deletedAt: null };
      const current = await Event.findOne(active).session(session);
      if (!current) throw notFound();
      const rescheduled =
        current.dateTime.getTime() !== details.dateTime.getTime();
      if (rescheduled || current.venue !== details.venue)
        await ensureUnlocked(id, session);
      if (rescheduled && details.dateTime.getTime() <= Date.now())
        throw new HttpError(
          400,
          "INVALID_INPUT",
          "A changed start time must be in the future",
        );
      return Event.findOneAndUpdate(
        active,
        { $set: details },
        { session, returnDocument: "after", runValidators: true },
      ).orFail(notFound);
    })
    .catch(handleWriteError);
}

export function deleteEvent(id: string) {
  return mongoose.connection.transaction(async (session) => {
    await ensureUnlocked(id, session);
    return Event.findOneAndUpdate(
      { _id: id, deletedAt: null },
      { $set: { deletedAt: new Date() } },
      { session, returnDocument: "after" },
    ).orFail(notFound);
  });
}

export function addSeats(id: string, seats: number) {
  return mongoose.connection.transaction(async (session) => {
    const active = { _id: id, deletedAt: null };
    // Aggregate pipelines require a real ObjectId. Keep room for every outstanding ticket.
    const [confirmed] = await Booking.aggregate<{ tickets: number }>([
      {
        $match: {
          eventId: new mongoose.Types.ObjectId(id),
          status: "confirmed",
        },
      },
      { $group: { _id: null, tickets: { $sum: "$tickets" } } },
    ]).session(session);
    const ceiling = Number.MAX_SAFE_INTEGER - seats - (confirmed?.tickets ?? 0);
    const updated = await Event.findOneAndUpdate(
      { ...active, availableSeats: { $lte: ceiling } },
      { $inc: { availableSeats: seats } },
      { session, returnDocument: "after" },
    );
    if (updated) return updated;
    if (!(await Event.exists(active).session(session))) throw notFound();
    throw new HttpError(
      409,
      "CAPACITY_OVERFLOW",
      "Capacity must leave room to restore all confirmed tickets",
    );
  });
}
