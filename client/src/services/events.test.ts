import { afterEach, expect, it } from "vitest";
import { api } from "./api";
import {
  createEvent,
  upcomingEvents,
  searchEvents,
  adminEvents,
  updateEvent,
  deleteEvent,
  addSeats,
} from "./events";

const original = api.defaults.adapter;
afterEach(() => {
  api.defaults.adapter = original;
});
it("uses the event API contract and unwraps its data envelope", async () => {
  const id = "0123456789abcdef01234567";
  const details = {
    eventCode: "LIVE-1",
    name: "Jazz",
    venue: "Hall",
    category: "Concert" as const,
    dateTime: "2030-03-04T12:00:00.000Z",
    ticketPricePaise: 25000,
  };
  const input = { ...details, availableSeats: 10 };
  const event = {
    ...input,
    id,
    deletedAt: null,
    createdAt: "2030-03-01T00:00:00.000Z",
    updatedAt: "2030-03-01T00:00:00.000Z",
  };
  const filters = {
    name: "Jazz",
    venue: "Hall",
    category: details.category,
    from: details.dateTime,
    to: details.dateTime,
    minPricePaise: 0,
    maxPricePaise: 25000,
  };
  const calls: unknown[] = [];
  api.defaults.adapter = async (config) => {
    calls.push([
      config.method,
      config.url,
      config.params,
      config.data && JSON.parse(config.data),
    ]);
    return {
      status: 200,
      statusText: "OK",
      config,
      headers: {},
      data: { data: config.method === "get" ? [event] : event },
    };
  };
  expect(await upcomingEvents()).toEqual([event]);
  expect(await searchEvents(filters)).toEqual([event]);
  expect(await adminEvents()).toEqual([event]);
  expect(await createEvent(input)).toEqual(event);
  expect(await updateEvent(id, details)).toEqual(event);
  expect(await addSeats(id, 50)).toEqual(event);
  expect(await deleteEvent(id)).toEqual(event);
  expect(calls).toEqual([
    ["get", "/events", undefined, undefined],
    ["get", "/events/search", filters, undefined],
    ["get", "/events/admin", undefined, undefined],
    ["post", "/events", undefined, input],
    ["put", "/events/" + id, undefined, details],
    ["post", "/events/" + id + "/add-seats", undefined, { seats: 50 }],
    ["delete", "/events/" + id, undefined, undefined],
  ]);
});
