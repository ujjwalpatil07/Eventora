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
