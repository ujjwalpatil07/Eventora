import { Router } from "express";
import { z } from "zod";
import { authenticate, requireAdmin } from "../auth/routes.js";
import type { JwtSettings } from "../auth/tokens.js";
import { createSchema } from "./schemas.js";
import { createEvent } from "./service.js";

const noQuery = z.strictObject({});
export function eventRoutes(settings?: JwtSettings) {
  const routes = Router();
  routes.use(authenticate(settings));
  routes.post("/", requireAdmin, async (req, res) => {
    noQuery.parse(req.query);
    const data = await createEvent(createSchema.parse(req.body));
    res.status(201).json({ data });
  });
  return routes;
}
