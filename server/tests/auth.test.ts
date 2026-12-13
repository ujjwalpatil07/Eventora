import jwt from "jsonwebtoken";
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
const secret = "s".repeat(48);
const settings = { JWT_SECRET: secret, JWT_EXPIRES_IN: "15m" };
const login = (fields: object = { email, password }) =>
  request(createApp(undefined, settings)).post("/api/auth/login").send(fields);

describe("login", () => {
  it("uses normalized email and issues a minimal signed, expiring session", async () => {
    const {
      body: { data: user },
    } = await register().expect(201);
    const { body } = await login({ email: signup.email, password }).expect(200);
    const { token, expiresAt } = body.data;
    expect(body).toEqual({ data: { user, token, expiresAt } });
    const claims = jwt.verify(token, secret, {
      algorithms: ["HS256"],
    }) as jwt.JwtPayload;
    expect(claims).toEqual({
      sub: user.id,
      exp: expect.any(Number),
      iat: expect.any(Number),
    });
    expect(claims.exp! - claims.iat!).toBe(900);
    expect(expiresAt).toBe(new Date(claims.exp! * 1000).toISOString());
  });
  it("returns the same error for unknown email and incorrect password", async () => {
    await register().expect(201);
    const wrong = await login({ email, password: password.trim() }).expect(401);
    const missing = await login({
      email: "unknown@example.test",
      password,
    }).expect(401);
    expect(wrong.body).toEqual({
      error: { code: "INVALID_CREDENTIALS", message: expect.any(String) },
    });
    expect(missing.body).toEqual(wrong.body);
  });
  it.each([
    { email: { $ne: null }, password },
    { email, password: "€".repeat(25) },
    { email, password, role: "ADMIN" },
  ])("rejects invalid credentials %j", async (fields) => {
    const { body } = await login(fields).expect(400);
    expect(body.error.code).toBe("INVALID_INPUT");
  });
  it.each(["register", "login"])(
    "limits repeated %s attempts",
    async (path) => {
      const app = createApp(undefined, settings);
      const attempt = () =>
        request(app)
          .post("/api/auth/" + path)
          .send({});
      for (let i = 0; i < 10; i++) await attempt().expect(400);
      const { body } = await attempt().expect(429);
      expect(body.error.code).toBe("RATE_LIMITED");
    },
  );
});
