import { expect, it } from "vitest";
import { environment } from "../src/config/env.js";

const valid = {
  NODE_ENV: "production",
  PORT: "5000",
  MONGODB_URI: "mongodb://localhost:27017/eventora?replicaSet=rs0",
  JWT_SECRET: "x".repeat(32),
  JWT_EXPIRES_IN: "1h",
  CLIENT_ORIGIN: "http://localhost:5173",
};

it("parses the configured port", () => {
  expect(environment.parse(valid).PORT).toBe(5000);
});

it.each([
  ["PORT", "65536"],
  ["MONGODB_URI", "https://example.com"],
  ["MONGODB_URI", "mongodb://"],
  ["JWT_SECRET", "short"],
  ["JWT_SECRET", " ".repeat(32)],
  ["JWT_EXPIRES_IN", "0h"],
  ["JWT_EXPIRES_IN", "3600"],
  ["CLIENT_ORIGIN", "http://localhost:5173/path"],
  ["CLIENT_ORIGIN", "ftp://example.org"],
])("rejects unsafe %s values", (key, value) => {
  expect(environment.safeParse({ ...valid, [key]: value }).success).toBe(false);
});
