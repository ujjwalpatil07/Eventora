import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../auth/routes.js";
import type { JwtSettings } from "../auth/tokens.js";
import { bookingHistory, cancelBooking } from "./service.js";

export function bookingRoutes(settings?: JwtSettings) {
  const routes = Router();
  routes.use(authenticate(settings));
  routes.get("/me", async (req, res) => {
    z.strictObject({}).parse(req.query);
    z.undefined().parse(req.body);
    res
      .set("Cache-Control", "no-store")
      .json({ data: await bookingHistory(req.user!.id) });
  });
  routes.post("/:id/cancel", async (req, res) => {
    z.strictObject({}).parse(req.query);
    z.undefined().parse(req.body);
    const id = z
      .string()
      .regex(/^[a-f0-9]{24}$/i)
      .parse(req.params.id);
    const data = await cancelBooking(req.user!.id, id);
    res.json({ data });
  });
  return routes;
}
