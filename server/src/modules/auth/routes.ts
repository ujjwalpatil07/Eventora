import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { credentialsSchema, signupSchema } from "./schemas.js";
import { login, register } from "./service.js";
import { jwtSettings, type JwtSettings } from "./tokens.js";

function limitAttempts() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: {
      error: {
        code: "RATE_LIMITED",
        message: "Too many attempts. Try again later.",
      },
    },
  });
}

export function authRoutes(settings?: JwtSettings) {
  const routes = Router();
  const noQuery = z.strictObject({});
  routes.post("/register", limitAttempts(), async (req, res) => {
    noQuery.parse(req.query);
    const data = await register(signupSchema.parse(req.body));
    res.status(201).json({ data });
  });
  routes.post("/login", limitAttempts(), async (req, res) => {
    noQuery.parse(req.query);
    const credentials = credentialsSchema.parse(req.body);
    const data = await login(
      credentials,
      settings ?? jwtSettings.parse(process.env),
    );
    res.set("Cache-Control", "no-store").json({ data });
  });
  return routes;
}
