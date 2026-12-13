import request from "supertest";
import { it } from "vitest";
import { createApp } from "../src/app.js";

it("GET /api/health reports a running API without database access", async () => {
  await request(createApp()).get("/api/health").expect(200, { status: "ok" });
});
