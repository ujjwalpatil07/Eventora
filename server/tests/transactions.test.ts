import mongoose from "mongoose";
import { it, expect } from "vitest";
import { useTestReplicaSet } from "./replicaSet.js";

useTestReplicaSet();

it("commits a transaction on the isolated replica set", async () => {
  const probes = mongoose.connection.collection("probes");
  await mongoose.connection.transaction(async (session) => {
    await probes.insertOne({ value: "committed" }, { session });
  });
  expect(await probes.countDocuments()).toBe(1);
});

it("rolls back writes on failure and starts with clean collections", async () => {
  const probes = mongoose.connection.collection("probes");
  expect(await probes.countDocuments()).toBe(0);
  await expect(
    mongoose.connection.transaction(async (session) => {
      await probes.insertOne({ value: "uncommitted" }, { session });
      throw new Error("abort probe");
    }),
  ).rejects.toThrow("abort probe");
  expect(await probes.countDocuments()).toBe(0);
});
