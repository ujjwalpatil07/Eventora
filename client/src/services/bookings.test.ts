import { afterEach, expect, it } from "vitest";
import { api } from "./api";
import { bookTickets, myBookings, cancelBooking } from "./bookings";

const adapter = api.defaults.adapter;
afterEach(() => {
  api.defaults.adapter = adapter;
});
it("sends only ticket count, reads personal history and cancels by booking id with no body", async () => {
  const eventId = "123456789012345678901234";
  const id = "abcdefabcdefabcdefabcdef";
  const booking = {
    id,
    eventId,
    userId: "111111111111111111111111",
    tickets: 2,
    unitPricePaise: 25000,
    totalPricePaise: 50000,
    status: "confirmed",
    bookedAt: "2030-03-01T12:00:00.000Z",
    cancelledAt: null,
  };
  const event = {
    id: eventId,
    eventCode: "GIG",
    name: "Jazz",
    venue: "Hall A",
    category: "Concert",
    dateTime: "2030-03-02T12:00:00.000Z",
    ticketPricePaise: 30000,
    availableSeats: 1,
    deletedAt: null,
    createdAt: booking.bookedAt,
    updatedAt: booking.bookedAt,
  };
  const history = [{ ...booking, event }];
  const cancelled = {
    ...booking,
    status: "cancelled",
    cancelledAt: "2030-03-01T12:05:00.000Z",
  };
  const replies = [booking, history, cancelled];
  const calls: unknown[] = [];
  api.defaults.adapter = async (config) => {
    calls.push([
      config.method,
      config.url,
      config.data && JSON.parse(config.data),
    ]);
    return {
      data: { data: replies.shift() },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
  };
  expect(await bookTickets(eventId, 2)).toEqual(booking);
  expect(await myBookings()).toEqual(history);
  expect(await cancelBooking(id)).toEqual(cancelled);
  expect(calls).toEqual([
    ["post", "/events/" + eventId + "/book", { tickets: 2 }],
    ["get", "/bookings/me", undefined],
    ["post", "/bookings/" + id + "/cancel", undefined],
  ]);
});
