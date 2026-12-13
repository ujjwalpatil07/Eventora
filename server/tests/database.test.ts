import { expect, it, vi } from "vitest";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
it("reports a ready replica set with no connection details", async () => {
  const replica = await MongoMemoryReplSet.create({
    binary: { version: "8.2.11" },
    replSet: { count: 1 },
  });
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  try {
    await connectDatabase(replica.getUri("eventora_test"));
    expect(log.mock.calls).toEqual([
      ["[Database] MongoDB connected successfully."],
    ]);
  } finally {
    log.mockRestore();
    await disconnectDatabase();
    await replica.stop();
  }
}, 180000);
