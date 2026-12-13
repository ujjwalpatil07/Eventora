import { seedAdmin } from "../src/modules/auth/service.js";
import express from "express";
import { authenticate, requireAdmin } from "../src/modules/auth/routes.js";
import { handleError } from "../src/middleware/errors.js";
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
function protectedApp() {
  const app = express();
  app.use(authenticate(settings));
  app.get("/private", (req, res) => {
    res.json(req.user);
  });
  app.get("/admin", requireAdmin, (_req, res) => {
    res.sendStatus(204);
  });
  app.use(handleError);
  return app;
}

describe("authorization", () => {
  it("accepts login tokens and resolves role changes and deletion on each request", async () => {
    const app = protectedApp();
    const {
      body: { data: user },
    } = await register().expect(201);
    const {
      body: {
        data: { token },
      },
    } = await login().expect(200);
    const get = (path: string) =>
      request(app)
        .get(path)
        .set("Authorization", "Bearer " + token);
    await get("/private").expect(200, user);
    const forbidden = await get("/admin").expect(403);
    expect(forbidden.body.error.code).toBe("FORBIDDEN");
    await users().updateOne({ email }, { $set: { role: "ADMIN" } });
    await get("/admin").expect(204);
    await users().deleteOne({ email });
    await get("/private").expect(401);
  });
  it("uses the database role even with an ADMIN token claim", async () => {
    const {
      body: {
        data: { id },
      },
    } = await register().expect(201);
    const token = jwt.sign({ sub: id, role: "ADMIN" }, secret, {
      expiresIn: 60,
    });
    await request(protectedApp())
      .get("/admin")
      .set("Authorization", "Bearer " + token)
      .expect(403);
  });
  it.each([
    "missing",
    "wrong scheme",
    "malformed",
    "invalid id",
    "expired",
    "wrong key",
    "wrong algorithm",
    "missing expiry",
    "nonexistent user",
  ])("rejects %s", async (kind) => {
    const app = protectedApp();
    const {
      body: {
        data: { id },
      },
    } = await register().expect(201);
    const sub =
      kind === "invalid id"
        ? "invalid"
        : kind === "nonexistent user"
          ? new mongoose.Types.ObjectId().toString()
          : id;
    const token = jwt.sign(
      { sub },
      kind === "wrong key" ? "k".repeat(48) : secret,
      {
        algorithm: kind === "wrong algorithm" ? "HS384" : "HS256",
        ...(kind === "missing expiry"
          ? {}
          : { expiresIn: kind === "expired" ? -10 : 60 }),
      },
    );
    const call = request(app).get("/private");
    if (kind !== "missing")
      call.set(
        "Authorization",
        kind === "wrong scheme"
          ? "Basic " + token
          : kind === "malformed"
            ? "Bearer broken"
            : "Bearer " + token,
      );
    const { body } = await call.expect(401);
    expect(body.error.code).toBe("UNAUTHENTICATED");
  });
});
describe("admin provisioning", () => {
  it("creates an admin and preserves credentials when run again", async () => {
    const first = await seedAdmin(signup);
    expect(first).toEqual({
      id: expect.any(String),
      name: "Ana",
      email,
      role: "ADMIN",
    });
    const saved = await users().findOne({ email });
    expect(await bcrypt.compare(password, saved!.passwordHash)).toBe(true);
    const again = await seedAdmin({
      ...signup,
      email,
      name: "Other",
      password: "different pass",
    });
    expect(again).toEqual(first);
    expect(await users().countDocuments()).toBe(1);
    expect((await users().findOne({ email }))!.passwordHash).toBe(
      saved!.passwordHash,
    );
    const { body } = await login().expect(200);
    expect(body.data.user).toEqual(first);
  });
  it("refuses to promote a registered USER", async () => {
    await register().expect(201);
    const original = await users().findOne({ email });
    await expect(seedAdmin({ ...signup, email })).rejects.toThrow(
      /existing user/i,
    );
    expect(await users().findOne({ email })).toEqual(original);
  });
  it("validates required seed credentials before writing", async () => {
    await expect(seedAdmin({ ...signup, password: "" })).rejects.toThrow();
    expect(await users().countDocuments()).toBe(0);
  });
});
