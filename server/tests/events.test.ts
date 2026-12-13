import mongoose from "mongoose";
import request from "supertest";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { createApp } from "../src/app.js";
import { User } from "../src/modules/auth/user.js";
import { issueToken } from "../src/modules/auth/tokens.js";
import { useTestReplicaSet } from "./replicaSet.js";

useTestReplicaSet();
const now = "2030-03-01T12:00:00.000Z";
const start = "2030-03-04T12:00:00.000Z";
const settings = { JWT_SECRET: "t".repeat(40), JWT_EXPIRES_IN: "1h" };
const api = request(createApp(undefined, settings));
const path = "/api/events";
const collection = () => mongoose.connection.collection("events");
const details = {
  eventCode: "LIVE-1",
  name: "Jazz [Live]",
  venue: "Hall A+",
  category: "Concert",
  dateTime: start,
  ticketPricePaise: 25000,
};
const input = { ...details, availableSeats: 30 };
let admin: string;
let member: string;

async function identity(role: "USER" | "ADMIN") {
  const user = await User.create({
    name: role,
    email: role + "@example.test",
    passwordHash: "unused",
    role,
  });
  return "Bearer " + issueToken(String(user._id), settings).token;
}
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
  admin = await identity("ADMIN");
  member = await identity("USER");
});
afterEach(() => {
  vi.useRealTimers();
});

const create = (changes: object = {}) =>
  api
    .post(path)
    .set("Authorization", admin)
    .send({ ...input, ...changes });

describe("creation", () => {
  it("persists normalized details, UTC time and public fields only", async () => {
    const { body } = await create({
      eventCode: " live-1 ",
      name: " Jazz [Live] ",
      venue: " Hall A+ ",
      dateTime: "2030-03-04T17:30:00+05:30",
    }).expect(201);
    expect(body).toEqual({
      data: {
        ...input,
        id: expect.stringMatching(/^[a-f0-9]{24}$/),
        deletedAt: null,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    });
    expect(
      await collection().findOne({ eventCode: details.eventCode }),
    ).toMatchObject({
      dateTime: new Date(start),
      availableSeats: 30,
      ticketPricePaise: 25000,
    });
    expect(await collection().indexes()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ key: { eventCode: 1 }, unique: true }),
        expect.objectContaining({ key: { dateTime: 1 } }),
      ]),
    );
  });
  it("requires an authenticated admin", async () => {
    await api.post(path).send(input).expect(401);
    await api.post(path).set("Authorization", member).send(input).expect(403);
    expect(await collection().countDocuments()).toBe(0);
  });
  it.each([
    { eventCode: " " },
    { eventCode: "bad!" },
    { eventCode: "a".repeat(33) },
    { name: " " },
    { venue: "a".repeat(151) },
    { category: "Unknown" },
    { dateTime: now },
    { dateTime: "2020-01-01T00:00:00Z" },
    { dateTime: "2030-02-30T12:00:00Z" },
    { dateTime: "2030-03-05T12:00:00" },
    { ticketPricePaise: -1 },
    { ticketPricePaise: 1.5 },
    { ticketPricePaise: 2 ** 53 },
    { ticketPricePaise: "100" },
    { availableSeats: -1 },
    { availableSeats: 0.5 },
    { availableSeats: 2 ** 53 },
    { deletedAt: null },
    { _id: "override" },
    { name: { $ne: null } },
  ])("rejects invalid creation %j", async (fields) => {
    const { body } = await create(fields).expect(400);
    expect(body.error.code).toBe("INVALID_INPUT");
    expect(await collection().countDocuments()).toBe(0);
  });
  it("accepts zero price and initial availability", async () => {
    await create({ ticketPricePaise: 0, availableSeats: 0 }).expect(201);
  });
  it("keeps one record when normalized codes race and reports the duplicate", async () => {
    const results = await Promise.all([
      create(),
      create({ eventCode: " live-1 " }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409)?.body.error).toEqual({
      code: "EVENT_CODE_TAKEN",
      message: expect.stringMatching(/event code/i),
    });
    await create({ eventCode: "Live-1" }).expect(409);
    expect(await collection().countDocuments()).toBe(1);
  });
});
const read = (suffix = "", token = member) =>
  api.get(path + suffix).set("Authorization", token);
const later = "2030-03-05T12:00:00.000Z";
const past = "2030-02-28T12:00:00.000Z";
async function catalog() {
  const rows = [
    {
      eventCode: "LATER",
      dateTime: new Date(later),
      ticketPricePaise: 50000,
      venue: "East Hall",
    },
    {
      eventCode: "B",
      name: "Big Game",
      venue: "Oval",
      category: "Sports",
      ticketPricePaise: 0,
    },
    { eventCode: "A", availableSeats: 0 },
    { eventCode: "NOW", dateTime: new Date(now) },
    { eventCode: "PAST", dateTime: new Date(past) },
    { eventCode: "REMOVED", deletedAt: new Date(past) },
  ];
  await collection().insertMany(
    rows.map((row, i) => ({
      ...input,
      dateTime: new Date(start),
      deletedAt: null,
      createdAt: new Date(past),
      updatedAt: new Date(past),
      _id: new mongoose.Types.ObjectId((100 - i).toString().padStart(24, "0")),
      ...row,
    })),
  );
}
const codes = (body: { data: { eventCode: string }[] }) =>
  body.data.map((event) => event.eventCode);
describe("discovery", () => {
  beforeEach(catalog);
  it.each(["", "/search"])(
    "limits %s to members and orders by start then ID including sellouts",
    async (suffix) => {
      await api.get(path + suffix).expect(401);
      const { body } = await read(suffix).expect(200);
      expect(codes(body)).toEqual(["A", "B", "LATER"]);
      expect(body.data[0]).toMatchObject({
        dateTime: start,
        availableSeats: 0,
        id: expect.any(String),
      });
      expect(body.data[0]).not.toHaveProperty("_id");
      expect(codes((await read(suffix, admin).expect(200)).body)).toEqual([
        "A",
        "B",
        "LATER",
      ]);
    },
  );
  it("restricts the all-dates listing to admins and hides removed events", async () => {
    await api.get(path + "/admin").expect(401);
    await read("/admin").expect(403);
    expect(codes((await read("/admin", admin).expect(200)).body)).toEqual([
      "PAST",
      "NOW",
      "A",
      "B",
      "LATER",
    ]);
  });
  it.each([
    { filters: { name: "aZZ [" }, matches: ["A", "LATER"] },
    { filters: { venue: "a+" }, matches: ["A"] },
    { filters: { name: ".*" }, matches: [] },
    { filters: { category: "Sports" }, matches: ["B"] },
    { filters: { from: start, to: start }, matches: ["A", "B"] },
    { filters: { from: later }, matches: ["LATER"] },
    { filters: { to: now }, matches: [] },
    {
      filters: { minPricePaise: "25000", maxPricePaise: "50000" },
      matches: ["A", "LATER"],
    },
    { filters: { maxPricePaise: "0" }, matches: ["B"] },
    { filters: { minPricePaise: "25001" }, matches: ["LATER"] },
    {
      filters: {
        category: "Concert",
        name: "JAZZ",
        venue: "hall",
        from: start,
        to: later,
        minPricePaise: "25000",
        maxPricePaise: "25000",
      },
      matches: ["A"],
    },
    { filters: { venue: "Oval", category: "Concert" }, matches: [] },
  ])(
    "combines inclusive literal filters $filters",
    async ({ filters, matches }) => {
      const { body } = await read("/search").query(filters).expect(200);
      expect(codes(body)).toEqual(matches);
    },
  );
  it.each([
    "from=invalid",
    "to=2030-02-30T00:00:00Z",
    "from=" + later + "&to=" + start,
    "minPricePaise=2&maxPricePaise=1",
    "maxPricePaise=-1",
    "minPricePaise=1.5",
    "minPricePaise=1e3",
    "minPricePaise=9007199254740992",
    "category=Unknown",
    "name=",
    "venue=x&venue=y",
    "name%5B%24ne%5D=x",
    "%24where=x",
    "unknown=1",
  ])("rejects malformed filters %s", async (query) => {
    const { body } = await read("/search?" + query).expect(400);
    expect(body.error.code).toBe("INVALID_INPUT");
  });
  it("rejects unexpected list queries and search bodies", async () => {
    await read("?all=true").expect(400);
    await read("/search").send({ name: "Jazz" }).expect(400);
  });
});
const missing = "ffffffffffffffffffffffff";
async function createId(changes: object = {}): Promise<string> {
  const { body } = await create(changes).expect(201);
  return body.data.id;
}
const byId = (id: string) => ({ _id: new mongoose.Types.ObjectId(id) });
const edit = (id: string, changes: object = {}, token = admin) =>
  api
    .put(path + "/" + id)
    .set("Authorization", token)
    .send({ ...details, ...changes });

describe("updates", () => {
  it("allows edits including the same normalized code and preserves inventory", async () => {
    const id = await createId();
    const changes = {
      name: "Night Run",
      venue: "Park",
      category: "Sports",
      dateTime: later,
      ticketPricePaise: 100,
    };
    const { body } = await edit(id, {
      ...changes,
      eventCode: " live-1 ",
    }).expect(200);
    expect(body.data).toMatchObject({ ...input, ...changes, id });
    expect(await collection().findOne(byId(id))).toMatchObject({
      name: "Night Run",
      availableSeats: 30,
    });
  });
  it("rejects a conflicting normalized code without mutating either event", async () => {
    const id = await createId();
    await createId({ eventCode: "SECOND" });
    const { body } = await edit(id, {
      eventCode: " second ",
      name: "Wrong",
    }).expect(409);
    expect(body.error.code).toBe("EVENT_CODE_TAKEN");
    expect(await collection().findOne(byId(id))).toMatchObject({
      eventCode: details.eventCode,
      name: details.name,
    });
  });
  it("checks authorization before inspecting an update", async () => {
    await api.put(path + "/bad").expect(401);
    await edit("bad", {}, member).expect(403);
  });
  it("rejects invalid ids, absent and soft-deleted records", async () => {
    await edit("bad").expect(400);
    await edit(missing).expect(404);
    const id = await createId();
    await collection().updateOne(byId(id), {
      $set: { deletedAt: new Date(now) },
    });
    await edit(id).expect(404);
  });
  it("requires all details and blocks protected fields and invalid values", async () => {
    const id = await createId();
    await api
      .put(path + "/" + id)
      .set("Authorization", admin)
      .send({ name: "Only name" })
      .expect(400);
    for (const invalid of [
      { availableSeats: 200 },
      { deletedAt: null },
      { createdAt: now },
      { _id: id },
      { $inc: { availableSeats: 99 } },
      { ticketPricePaise: 1.2 },
      { dateTime: now },
    ]) {
      await edit(id, invalid).expect(400);
    }
    expect(await collection().findOne(byId(id))).toMatchObject({
      availableSeats: 30,
      ticketPricePaise: 25000,
    });
  });
  it("allows a historical start to remain unchanged but rejects a new past start", async () => {
    const id = await createId();
    await collection().updateOne(byId(id), {
      $set: { dateTime: new Date(past) },
    });
    await edit(id, { dateTime: past, name: "Archive" }).expect(200);
    await edit(id, { dateTime: now }).expect(400);
  });
});
const remove = (id: string, token = admin) =>
  api.delete(path + "/" + id).set("Authorization", token);
describe("deletion", () => {
  it("soft deletes once, hides the event everywhere and reserves its code", async () => {
    const id = await createId();
    const { body } = await remove(id).expect(200);
    expect(body.data).toMatchObject({
      id,
      eventCode: details.eventCode,
      deletedAt: now,
    });
    expect(await collection().findOne(byId(id))).toMatchObject({
      deletedAt: new Date(now),
      availableSeats: 30,
    });
    for (const suffix of ["", "/search", "/admin"]) {
      await read(suffix, admin).expect(200, { data: [] });
    }
    await remove(id).expect(404);
    await edit(id).expect(404);
    const duplicate = await create({ eventCode: " live-1 " }).expect(409);
    expect(duplicate.body.error.code).toBe("EVENT_CODE_TAKEN");
    const another = await createId({ eventCode: "OTHER" });
    await edit(another).expect(409);
  });
  it("rejects unauthorized deletions without changing the record", async () => {
    const id = await createId();
    await api.delete(path + "/" + id).expect(401);
    await remove(id, member).expect(403);
    expect(await collection().findOne(byId(id))).toMatchObject({
      deletedAt: null,
    });
  });
  it("validates the identifier and rejects missing events and unexpected bodies", async () => {
    await remove("bad").expect(400);
    const { body } = await remove(missing).expect(404);
    expect(body.error.code).toBe("NOT_FOUND");
    const id = await createId();
    await remove(id).send({ force: true }).expect(400);
  });
});
const add = (id: string, seats: unknown, token = admin) =>
  api
    .post(path + "/" + id + "/add-seats")
    .set("Authorization", token)
    .send({ seats });
describe("inventory", () => {
  it("adds to a sold-out event and returns the updated event", async () => {
    const id = await createId({ availableSeats: 0 });
    const { body } = await add(id, 50).expect(200);
    expect(body.data).toMatchObject({ ...input, id, availableSeats: 50 });
    expect(await collection().findOne(byId(id))).toMatchObject({
      availableSeats: 50,
    });
  });
  it("checks admin access before adding seats", async () => {
    const id = await createId();
    await api
      .post(path + "/" + id + "/add-seats")
      .send({ seats: 3 })
      .expect(401);
    await add(id, 3, member).expect(403);
    expect(await collection().findOne(byId(id))).toMatchObject({
      availableSeats: 30,
    });
  });
  it("rejects nonpositive, unsafe, malformed and unexpected input", async () => {
    const id = await createId();
    for (const value of [
      0,
      -1,
      0.1,
      2 ** 53,
      "3",
      null,
      undefined,
      { $gt: 0 },
    ]) {
      const { body } = await add(id, value).expect(400);
      expect(body.error.code).toBe("INVALID_INPUT");
    }
    await add(id, 3).send({ availableSeats: 400 }).expect(400);
    expect(await collection().findOne(byId(id))).toMatchObject({
      availableSeats: 30,
    });
  });
  it("rejects malformed ids and missing or deleted events", async () => {
    await add("bad", 1).expect(400);
    await add(missing, 1).expect(404);
    const id = await createId();
    await remove(id).expect(200);
    await add(id, 1).expect(404);
  });
  it("preserves every concurrent increment", async () => {
    const id = await createId();
    await Promise.all([1, 2, 5, 11].map((seats) => add(id, seats).expect(200)));
    expect(await collection().findOne(byId(id))).toMatchObject({
      availableSeats: 49,
    });
  });
  it("allows exactly one concurrent addition at the safe limit", async () => {
    const id = await createId({ availableSeats: Number.MAX_SAFE_INTEGER - 1 });
    const results = await Promise.all([add(id, 1), add(id, 1)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(results.find((r) => r.status === 409)?.body.error.code).toBe(
      "CAPACITY_OVERFLOW",
    );
    expect(await collection().findOne(byId(id))).toMatchObject({
      availableSeats: Number.MAX_SAFE_INTEGER,
    });
  });
});
describe("whitespace", () => {
  it("trims category on creation and update while retaining exact enum matching", async () => {
    const id = await createId({ category: " Concert " });
    const { body } = await edit(id, { category: " Theatre " }).expect(200);
    expect(body.data.category).toBe("Theatre");
    await edit(id, { category: "theatre" }).expect(400);
  });
  it("trims filter values before checking category and decimal prices", async () => {
    await createId();
    const { body } = await read("/search")
      .query({ category: " Concert ", minPricePaise: " 25000 " })
      .expect(200);
    expect(codes(body)).toEqual(["LIVE-1"]);
  });
});
