import request from "supertest";
import { it, expect } from "vitest";
import { createApp } from "../src/app.js";

const origin = "http://localhost:4567";
const app = createApp(origin);

it("sends security headers and permits the configured browser origin", async () => {
  await request(app)
    .get("/api/health")
    .set("Origin", origin)
    .expect("X-Content-Type-Options", "nosniff")
    .expect("Access-Control-Allow-Origin", origin);
});
it("does not authorize another origin", async () => {
  const result = await request(app)
    .get("/api/health")
    .set("Origin", "http://other.test");
  expect(result.headers["access-control-allow-origin"]).toBeUndefined();
});
it("returns a predictable JSON error on unknown routes", async () => {
  await request(app)
    .get("/missing")
    .expect(404, { error: { code: "NOT_FOUND", message: "Route not found" } });
});
it("does not echo invalid JSON or expose stack traces", async () => {
  await request(app)
    .post("/missing")
    .type("json")
    .send('{"private":')
    .expect(400, {
      error: { code: "INVALID_INPUT", message: "Invalid request body" },
    });
});
it("limits JSON payloads to 32 KiB", async () => {
  await request(app)
    .post("/missing")
    .send({ data: "a".repeat(32768) })
    .expect(413, {
      error: { code: "PAYLOAD_TOO_LARGE", message: "Request body too large" },
    });
});
