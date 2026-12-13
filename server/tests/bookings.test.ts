import mongoose from "mongoose";
import request from "supertest";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { createApp } from "../src/app.js";
import { User } from "../src/modules/auth/user.js";
import { issueToken } from "../src/modules/auth/tokens.js";
import { Event } from "../src/modules/events/event.js";
import { useTestReplicaSet } from "./replicaSet.js";

useTestReplicaSet();
const now = "2030-03-01T12:00:00.000Z";
const start = "2030-03-01T12:15:00.000Z";
const details = {
  eventCode: "GIG",
  name: "Jazz",
  venue: "Hall A",
  category: "Concert" as const,
  dateTime: start,
  ticketPricePaise: 25000,
};
const settings = { JWT_SECRET: "t".repeat(40), JWT_EXPIRES_IN: "1h" };
const api = request(createApp(undefined, settings));
const missing = "ffffffffffffffffffffffff";
const rows = () => mongoose.connection.collection("bookings");
let eventId: string, owner: string, admin: string, userId: string;
async function account(role: "USER" | "ADMIN") {
  const account = await User.create({
    name: role,
    email: role + "@example.test",
    passwordHash: "unused",
    role,
  });
  const id = String(account._id);
  return { id, token: "Bearer " + issueToken(id, settings).token };
}
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
  const buyer = await account("USER");
  owner = buyer.token;
  userId = buyer.id;
  admin = (await account("ADMIN")).token;
  eventId = String((await Event.create({ ...details, availableSeats: 3 }))._id);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const eventPath = () => "/api/events/" + eventId;
const book = (tickets: unknown = 2, token = owner) =>
  api
    .post(eventPath() + "/book")
    .set("Authorization", token)
    .send({ tickets });
const stock = async () =>
  (await Event.findById(eventId).orFail()).availableSeats;
async function unchanged(seats = 3) {
  expect(await stock()).toBe(seats);
  expect(await rows().countDocuments()).toBe(0);
}

describe("purchases", () => {
  it("deducts seats and records the owner, timestamps and historical price", async () => {
    const { body } = await book().expect(201);
    expect(body.data).toEqual({
      id: expect.stringMatching(/^[a-f0-9]{24}$/),
      userId,
      eventId,
      tickets: 2,
      unitPricePaise: 25000,
      totalPricePaise: 50000,
      status: "confirmed",
      bookedAt: now,
      cancelledAt: null,
    });
    expect(await stock()).toBe(1);
    expect(await rows().findOne({})).toMatchObject({
      userId: new mongoose.Types.ObjectId(userId),
      eventId: new mongoose.Types.ObjectId(eventId),
      tickets: 2,
      totalPricePaise: 50000,
      unitPricePaise: 25000,
      bookedAt: new Date(now),
      status: "confirmed",
    });
    expect(await rows().indexes()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: { userId: 1, bookedAt: -1 } }),
        expect.objectContaining({ key: { eventId: 1, status: 1 } }),
      ]),
    );
  });
  it("allows repeat purchases including exact sellout", async () => {
    await book().expect(201);
    await book(1).expect(201);
    expect(await stock()).toBe(0);
    expect(await rows().countDocuments()).toBe(2);
  });
  it("requires authentication", async () => {
    await api
      .post(eventPath() + "/book")
      .send({ tickets: 1 })
      .expect(401);
    await book(1, "Bearer broken").expect(401);
    await unchanged();
  });
  it("validates ids and rejects unexpected fields", async () => {
    await api
      .post("/api/events/bad/book")
      .set("Authorization", owner)
      .send({ tickets: 1 })
      .expect(400);
    for (const body of [
      {},
      { tickets: 1, userId: missing },
      { tickets: 2, unitPricePaise: 1 },
      { tickets: 1, status: "cancelled" },
    ]) {
      await api
        .post(eventPath() + "/book")
        .set("Authorization", owner)
        .send(body)
        .expect(400);
    }
    await book().query({ price: 1 }).expect(400);
    await unchanged();
  });
  it.each([0, -1, 1.5, 2 ** 53, "2", null, { $gt: 1 }])(
    "rejects invalid tickets %j",
    async (tickets) => {
      const { body } = await book(tickets).expect(400);
      expect(body.error.code).toBe("INVALID_INPUT");
      await unchanged();
    },
  );
  it.each([0, 1])(
    "rejects insufficient stock of %i",
    async (availableSeats) => {
      await Event.updateOne({ _id: eventId }, { availableSeats });
      const { body } = await book().expect(409);
      expect(body.error.code).toBe("INSUFFICIENT_SEATS");
      await unchanged(availableSeats);
    },
  );
  it("rejects missing and deleted events", async () => {
    await api
      .post("/api/events/" + missing + "/book")
      .set("Authorization", owner)
      .send({ tickets: 1 })
      .expect(404);
    await Event.updateOne({ _id: eventId }, { deletedAt: new Date() });
    const { body } = await book().expect(404);
    expect(body.error.code).toBe("NOT_FOUND");
    await unchanged();
  });
  it.each([now, "2030-02-28T12:00:00Z"])(
    "rejects a start at or before now (%s)",
    async (dateTime) => {
      await Event.updateOne({ _id: eventId }, { dateTime });
      const { body } = await book().expect(409);
      expect(body.error.code).toBe("EVENT_STARTED");
      await unchanged();
    },
  );
});
const edit = (changes: object) =>
  api
    .put(eventPath())
    .set("Authorization", admin)
    .send({ ...details, ...changes });

describe("contention", () => {
  it("sells the last seat once and reconciles persisted tickets", async () => {
    await Event.updateOne({ _id: eventId }, { availableSeats: 1 });
    const results = await Promise.all([book(1), book(1, admin)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409)?.body.error.code).toBe(
      "INSUFFICIENT_SEATS",
    );
    expect(await stock()).toBe(0);
    const confirmed = await rows().find({ status: "confirmed" }).toArray();
    expect(confirmed).toHaveLength(1);
    expect(confirmed[0]!.tickets).toBe(1);
  });
  it("undoes the decrement when the insert fails", async () => {
    const insert = vi
      .spyOn(mongoose.model("Booking").collection, "insertOne")
      .mockRejectedValueOnce(new Error("private insert failure"));
    const result = await book().expect(500);
    expect(insert).toHaveBeenCalledOnce();
    expect(result.body).toEqual({
      error: { code: "INTERNAL_ERROR", message: "Internal server error" },
    });
    await unchanged();
  });
  it("rejects unsafe totals with a business conflict and restores inventory", async () => {
    await Event.updateOne(
      { _id: eventId },
      { ticketPricePaise: Number.MAX_SAFE_INTEGER },
    );
    const response = await book();
    await unchanged();
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe("TOTAL_OVERFLOW");
  });
  it("captures one consistent price while an admin changes it", async () => {
    const [sale] = await Promise.all([
      book().expect(201),
      edit({ ticketPricePaise: 40000 }).expect(200),
    ]);
    const { unitPricePaise, totalPricePaise } = sale.body.data;
    expect([25000, 40000]).toContain(unitPricePaise);
    expect(totalPricePaise).toBe(2 * unitPricePaise);
    expect(await rows().findOne({})).toMatchObject({
      unitPricePaise,
      totalPricePaise,
    });
    expect(await Event.findById(eventId)).toMatchObject({
      availableSeats: 1,
      ticketPricePaise: 40000,
    });
  });
});
const history = () => api.get("/api/bookings/me").set("Authorization", owner);
describe("history", () => {
  it("requires authentication and rejects user selectors", async () => {
    await api.get("/api/bookings/me").expect(401);
    await history().query({ userId: missing }).expect(400);
    await history().expect(200, { data: [] });
  });
  it("only returns the owner's records with the original amounts and current event info", async () => {
    const first = (await book(1).expect(201)).body.data;
    await edit({ ticketPricePaise: 8000 }).expect(200);
    await book(1, admin).expect(201);
    vi.setSystemTime(new Date("2030-03-01T12:01:00Z"));
    const last = (await book(1).expect(201)).body.data;
    const { body } = await history().expect(200);
    const event = expect.objectContaining({
      ...details,
      id: eventId,
      ticketPricePaise: 8000,
      availableSeats: 0,
      deletedAt: null,
    });
    expect(body.data).toEqual([
      { ...last, event },
      { ...first, event },
    ]);
    expect(body.data[1].totalPricePaise).toBe(25000);
    expect(JSON.stringify(body)).not.toContain("passwordHash");
  });
  it("breaks time ties by descending ID and includes cancelled history for soft-deleted events", async () => {
    const a = (await book(1).expect(201)).body.data;
    const b = (await book(1).expect(201)).body.data;
    const cancelledAt = new Date(now);
    await rows().updateMany({}, { $set: { status: "cancelled", cancelledAt } });
    await Event.updateOne(
      { _id: eventId },
      { deletedAt: cancelledAt, availableSeats: 3 },
    );
    const { body } = await history().expect(200);
    expect(body.data).toEqual(
      [b, a].map((item) => ({
        ...item,
        status: "cancelled",
        cancelledAt: now,
        event: expect.objectContaining({
          id: eventId,
          deletedAt: now,
          venue: "Hall A",
        }),
      })),
    );
  });
});
const cancel = (id: string, token = owner) =>
  api.post("/api/bookings/" + id + "/cancel").set("Authorization", token);
async function reserve() {
  const { body } = await book().expect(201);
  return body.data.id as string;
}
async function stillConfirmed(seats = 1) {
  expect(await stock()).toBe(seats);
  expect(await rows().findOne({})).toMatchObject({
    status: "confirmed",
    cancelledAt: null,
    tickets: 2,
  });
}
describe("cancellation", () => {
  it("restores only the original seats and keeps the cancelled record", async () => {
    const booking = (await book().expect(201)).body.data;
    const { body } = await cancel(booking.id).expect(200);
    expect(body.data).toEqual({
      ...booking,
      status: "cancelled",
      cancelledAt: now,
    });
    expect(await rows().findOne({})).toMatchObject({
      status: "cancelled",
      cancelledAt: new Date(now),
    });
    const again = await cancel(booking.id).expect(409);
    expect(again.body.error.code).toBe("ALREADY_CANCELLED");
    expect(await stock()).toBe(3);
  });
  it("requires authentication and ownership even for admins", async () => {
    const id = await reserve();
    await api.post("/api/bookings/" + id + "/cancel").expect(401);
    const { body } = await cancel(id, admin).expect(403);
    expect(body.error.code).toBe("NOT_OWNER");
    await stillConfirmed();
  });
  it("rejects unknown ids, malformed ids and overrides", async () => {
    const id = await reserve();
    await cancel("invalid").expect(400);
    await cancel(missing).expect(404);
    await cancel(id).send({ tickets: 1, eventId: missing, userId }).expect(400);
    await cancel(id).query({ tickets: 1 }).expect(400);
    await stillConfirmed();
  });
  it.each([start, "2030-03-01T12:16:00Z"])(
    "rejects at or after start %s",
    async (time) => {
      const id = await reserve();
      vi.setSystemTime(new Date(time));
      const { body } = await cancel(id).expect(409);
      expect(body.error.code).toBe("EVENT_STARTED");
      await stillConfirmed();
    },
  );
  it("allows one concurrent cancellation and one restoration", async () => {
    const id = await reserve();
    const results = await Promise.all([cancel(id), cancel(id)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(results.find((r) => r.status === 409)?.body.error.code).toBe(
      "ALREADY_CANCELLED",
    );
    expect(await stock()).toBe(3);
    expect(await rows().countDocuments({ status: "cancelled" })).toBe(1);
  });
  it("rolls back status when the seat write fails", async () => {
    const id = await reserve();
    const restore = vi
      .spyOn(Event.collection, "findOneAndUpdate")
      .mockRejectedValueOnce(new Error("private restore failure"));
    const { body } = await cancel(id).expect(500);
    expect(restore).toHaveBeenCalledOnce();
    expect(body.error.code).toBe("INTERNAL_ERROR");
    await stillConfirmed();
  });
  it("guards the restoration even when the stored capacity is inconsistent", async () => {
    const id = await reserve();
    await Event.updateOne(
      { _id: eventId },
      { availableSeats: Number.MAX_SAFE_INTEGER },
    );
    const { body } = await cancel(id).expect(409);
    expect(body.error.code).toBe("CAPACITY_OVERFLOW");
    await stillConfirmed(Number.MAX_SAFE_INTEGER);
  });
});
const remove = () => api.delete(eventPath()).set("Authorization", admin);
const add = (seats: number) =>
  api
    .post(eventPath() + "/add-seats")
    .set("Authorization", admin)
    .send({ seats });

describe("safeguards", () => {
  it("locks deletion, venue and start but permits price and name edits without rewriting history", async () => {
    const id = await reserve();
    for (const call of [
      remove(),
      edit({ venue: "Other hall" }),
      edit({ dateTime: "2030-04-01T12:00:00Z" }),
    ]) {
      const { body } = await call.expect(409);
      expect(body.error.code).toBe("EVENT_LOCKED");
    }
    await edit({ ticketPricePaise: 8000, name: "New name" }).expect(200);
    await edit({ availableSeats: 99 }).expect(400);
    expect(await stock()).toBe(1);
    expect((await history()).body.data[0]).toMatchObject({
      id,
      unitPricePaise: 25000,
      totalPricePaise: 50000,
      event: { ticketPricePaise: 8000, venue: details.venue, dateTime: start },
    });
  });
  it("permits changes and deletion after full cancellation and retains history", async () => {
    const id = await reserve();
    await cancel(id).expect(200);
    await edit({ venue: "Other hall" }).expect(200);
    await remove().expect(200);
    const { body } = await history().expect(200);
    expect(body.data[0]).toMatchObject({
      id,
      status: "cancelled",
      event: { id: eventId, deletedAt: now },
    });
  });
  it.each(["delete", "venue", "start"])(
    "rechecks %s if booking commits between the admin read and write",
    async (operation) => {
      // Hold the first admin write at the driver boundary and let a real purchase commit.
      const write = Event.collection.findOneAndUpdate.bind(Event.collection);
      vi.spyOn(Event.collection, "findOneAndUpdate").mockImplementationOnce(
        async (...args) => {
          await book().expect(201);
          return write(...args);
        },
      );
      const change =
        operation === "delete"
          ? remove()
          : edit(
              operation === "venue"
                ? { venue: "Elsewhere" }
                : { dateTime: "2030-04-01T12:00:00Z" },
            );
      const { body } = await change.expect(409);
      expect(body.error.code).toBe("EVENT_LOCKED");
      await stillConfirmed();
      expect(await Event.findById(eventId)).toMatchObject({
        deletedAt: null,
        venue: details.venue,
        dateTime: new Date(start),
      });
    },
  );
  it("preserves inventory across a purchase, a cancellation and an increase", async () => {
    const id = await reserve();
    await Promise.all([
      book(1, admin).expect(201),
      cancel(id).expect(200),
      add(8).expect(200),
    ]);
    expect(await stock()).toBe(10);
    expect(
      await rows().countDocuments({ status: "confirmed", tickets: 1 }),
    ).toBe(1);
    expect(
      await rows().countDocuments({ status: "cancelled", tickets: 2 }),
    ).toBe(1);
  });
  it("reserves capacity for every outstanding ticket and excludes cancelled tickets", async () => {
    const id = await reserve();
    const other = (await book(1, admin).expect(201)).body.data.id;
    await cancel(other, admin).expect(200);
    const max = Number.MAX_SAFE_INTEGER;
    const overflow = await add(max - 2).expect(409);
    expect(overflow.body.error.code).toBe("CAPACITY_OVERFLOW");
    expect(await stock()).toBe(1);
    await add(max - 3).expect(200);
    await cancel(id).expect(200);
    expect(await stock()).toBe(max);
  });
});
describe("integrity", () => {
  it("keeps the booking confirmed if its event is unexpectedly unavailable", async () => {
    const id = await reserve();
    // Simulate inconsistent historical data outside the normal guarded deletion path.
    await Event.updateOne({ _id: eventId }, { deletedAt: new Date() });
    const { body } = await cancel(id).expect(404);
    expect(body.error.code).toBe("NOT_FOUND");
    await stillConfirmed();
  });
  it("never cancels when a non-JSON body attempts a partial cancellation", async () => {
    const id = await reserve();
    await cancel(id).type("text").send("tickets=1").expect(400);
    await stillConfirmed();
  });
  it("rejects unexpected bodies on history even when no JSON parser runs", async () => {
    await history().type("text").send("userId=other").expect(400);
  });
});
