import mongoose from "mongoose";
import { HttpError } from "../../middleware/errors.js";
import { Event } from "../events/event.js";
import { Booking } from "./booking.js";

export function bookTickets(userId: string, eventId: string, tickets: number) {
  return mongoose.connection.transaction(async (session) => {
    const bookedAt = new Date();
    const active = { _id: eventId, deletedAt: null };
    const event = await Event.findOneAndUpdate(
      {
        ...active,
        dateTime: { $gt: bookedAt },
        availableSeats: { $gte: tickets },
      },
      { $inc: { availableSeats: -tickets } },
      { session, returnDocument: "after" },
    );
    if (!event) {
      const current = await Event.findOne(active).session(session);
      if (!current) throw new HttpError(404, "NOT_FOUND", "Event not found");
      if (current.dateTime <= bookedAt)
        throw new HttpError(409, "EVENT_STARTED", "Event has already started");
      throw new HttpError(
        409,
        "INSUFFICIENT_SEATS",
        "Not enough seats available",
      );
    }
    const unitPricePaise = event.ticketPricePaise;
    const totalPricePaise = unitPricePaise * tickets;
    if (!Number.isSafeInteger(totalPricePaise))
      throw new HttpError(
        409,
        "TOTAL_OVERFLOW",
        "Booking total exceeds the safe integer limit",
      );
    return new Booking({
      userId,
      eventId,
      tickets,
      unitPricePaise,
      totalPricePaise,
      bookedAt,
    }).save({ session });
  });
}
export async function bookingHistory(userId: string) {
  const bookings = await Booking.find({ userId })
    .sort({ bookedAt: -1, _id: -1 })
    .populate("eventId");
  return bookings.map((booking) => ({
    ...booking.toJSON({ depopulate: true }),
    event: booking.eventId,
  }));
}
export function cancelBooking(userId: string, id: string) {
  return mongoose.connection.transaction(async (session) => {
    const cancelledAt = new Date();
    const booking = await Booking.findOneAndUpdate(
      { _id: id, userId, status: "confirmed" },
      { $set: { status: "cancelled", cancelledAt } },
      { session, returnDocument: "after" },
    );
    if (!booking) {
      const current = await Booking.findById(id).session(session);
      if (!current) throw new HttpError(404, "NOT_FOUND", "Booking not found");
      if (!current.userId.equals(userId))
        throw new HttpError(
          403,
          "NOT_OWNER",
          "Only the owner can cancel a booking",
        );
      throw new HttpError(
        409,
        "ALREADY_CANCELLED",
        "Booking is already cancelled",
      );
    }
    const active = { _id: booking.eventId, deletedAt: null };
    const restored = await Event.findOneAndUpdate(
      {
        ...active,
        dateTime: { $gt: cancelledAt },
        availableSeats: { $lte: Number.MAX_SAFE_INTEGER - booking.tickets },
      },
      { $inc: { availableSeats: booking.tickets } },
      { session, returnDocument: "after" },
    );
    if (!restored) {
      const current = await Event.findOne(active).session(session);
      if (!current) throw new HttpError(404, "NOT_FOUND", "Event not found");
      if (current.dateTime <= cancelledAt)
        throw new HttpError(409, "EVENT_STARTED", "Event has already started");
      throw new HttpError(
        409,
        "CAPACITY_OVERFLOW",
        "Cannot restore seats safely",
      );
    }
    return booking;
  });
}
