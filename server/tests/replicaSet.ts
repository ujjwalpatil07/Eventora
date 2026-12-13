import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { beforeAll, afterEach, afterAll } from "vitest";

// Opt in once per integration suite. Never read application configuration.
export function useTestReplicaSet() {
  let replica: MongoMemoryReplSet | undefined;
  let uri: string;
  const name = "eventora_test";
  beforeAll(async () => {
    replica = await MongoMemoryReplSet.create({
      binary: { version: "8.2.11" },
      replSet: { count: 1 },
    });
    uri = replica.getUri(name);
    await connectDatabase(uri);
  }, 600000);

  afterEach(async () => {
    const { db, host, port } = mongoose.connection;
    if (
      !db ||
      db.databaseName !== name ||
      host !== "127.0.0.1" ||
      new URL(uri).port !== String(port) ||
      uri !== replica?.getUri(name)
    ) {
      throw new Error("Refusing cleanup outside the owned test replica set");
    }
    for (const collection of await db.collections()) {
      await collection.deleteMany({});
    }
  });

  afterAll(async () => {
    try {
      await disconnectDatabase();
    } finally {
      await replica?.stop();
    }
  });
}
