import { expect, it } from "vitest";
import { useTestReplicaSet } from "./replicaSet.js";
import { Event } from "../src/modules/events/event.js";
import { categories, createSchema } from "../src/modules/events/schemas.js";
import { seedEvents } from "../scripts/demo.js";
useTestReplicaSet();
it("inserts future demo events once without replacing edits or deleted codes", async () => {
  const count = await seedEvents();
  expect(count).toBeGreaterThanOrEqual(8);
  expect(count).toBeLessThanOrEqual(10);
  const events = await Event.find().lean();
  expect(events).toHaveLength(count);
  expect(new Set(events.map((e) => e.category))).toEqual(new Set(categories));
  expect(events.some((e) => !e.availableSeats)).toBe(true);
  for (const e of events)
    expect(
      createSchema
        .strip()
        .safeParse({ ...e, dateTime: e.dateTime.toISOString() }).success,
    ).toBe(true);
  await Event.updateOne(
    { _id: events[0]!._id },
    { $set: { name: "Keep me", deletedAt: new Date() } },
  );
  const before = await Event.find().sort({ _id: 1 }).lean();
  expect(await seedEvents()).toBe(0);
  expect(await Event.find().sort({ _id: 1 }).lean()).toEqual(before);
});
