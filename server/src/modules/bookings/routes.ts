import { Router, type Request } from "express";
import { z } from "zod";
import { authenticate } from "../auth/routes.js";
import type { JwtSettings } from "../auth/tokens.js";
import { bookingHistory, cancelBooking } from "./service.js";

const bookingId = z.string().regex(/^[a-f0-9]{24}$/i);
function requireEmptyInput(req: Request) {
  z.strictObject({}).parse(req.query);
  // Express leaves req.body undefined for content types outside its JSON parser.
  z.object({
    "content-length": z.literal("0").optional(),
    "transfer-encoding": z.undefined().optional(),
  }).parse(req.headers);
}

export function bookingRoutes(settings?: JwtSettings) {
  const routes = Router();
  routes.use(authenticate(settings));
  routes.get("/me", async (req, res) => {
    requireEmptyInput(req);
    res
      .set("Cache-Control", "no-store")
      .json({ data: await bookingHistory(req.user!.id) });
  });
  routes.post("/:id/cancel", async (req, res) => {
    requireEmptyInput(req);
    const id = bookingId.parse(req.params.id);
    res.json({ data: await cancelBooking(req.user!.id, id) });
  });
  return routes;
}
