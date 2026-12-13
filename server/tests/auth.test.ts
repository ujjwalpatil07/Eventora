import bcrypt from "bcrypt";
import mongoose from "mongoose";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { useTestReplicaSet } from "./replicaSet.js";

useTestReplicaSet();
const email = "ana@example.test";
const password = " test pass ";
const signup = { name: " Ana ", email: " ANA@Example.Test ", password };
const register = (fields: object = signup) =>
  request(createApp()).post("/api/auth/register").send(fields);
const users = () => mongoose.connection.collection("users");

describe("registration", () => {
  it("creates a normalized USER with a private bcrypt hash", async () => {
    const response = await register().expect(201);
    const saved = await users().findOne({ email });
    expect(saved).toMatchObject({
      name: "Ana",
      role: "USER",
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
    });
    expect(saved).not.toHaveProperty("password");
    expect(await bcrypt.compare(password, saved!.passwordHash)).toBe(true);
    expect(response.body).toEqual({
      data: { id: String(saved!._id), name: "Ana", email, role: "USER" },
    });
    expect(
      await mongoose.model("User").findOne({ email }).lean(),
    ).not.toHaveProperty("passwordHash");
  });
  it.each([
    { name: " " },
    { name: "a".repeat(101) },
    { email: "nope" },
    { email: { $ne: null } },
    { password: "short" },
    { password: "€".repeat(25) },
    { role: "ADMIN" },
    { passwordHash: "override" },
  ])("rejects %j without writing", async (invalid) => {
    const result = await register({ ...signup, ...invalid }).expect(400);
    expect(result.body.error.code).toBe("INVALID_INPUT");
    expect(await users().countDocuments()).toBe(0);
  });
  it("accepts exactly 72 UTF-8 bytes", async () => {
    await register({ ...signup, password: "€".repeat(24) }).expect(201);
  });
  it("rejects an existing normalized address", async () => {
    await register().expect(201);
    const response = await register({ ...signup, email }).expect(409);
    expect(response.body.error.code).toBe("EMAIL_TAKEN");
  });
  it("lets the unique index resolve concurrent signups", async () => {
    const results = await Promise.all([
      register(),
      register({ ...signup, email }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409)?.body.error.code).toBe(
      "EMAIL_TAKEN",
    );
    expect(await users().countDocuments()).toBe(1);
    expect(await users().indexes()).toContainEqual(
      expect.objectContaining({ key: { email: 1 }, unique: true }),
    );
  });
});
