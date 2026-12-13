import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { useTestReplicaSet } from "./replicaSet.js";
import { Booking } from "../src/modules/bookings/booking.js";

const log = vi.spyOn(console, "log").mockImplementation(() => {});
beforeAll(() => {
  log.mockClear();
});
useTestReplicaSet();
afterAll(() => {
  log.mockRestore();
});
it("reports a ready replica set with no connection details", async () => {
  expect(await Booking.collection.indexes()).toHaveLength(3);
  expect(log.mock.calls).toEqual([
    ["[Database] MongoDB connected successfully."],
  ]);
});
