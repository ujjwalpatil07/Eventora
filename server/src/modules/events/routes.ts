import { bookTickets } from "../bookings/service.js";
import { Router } from "express";
import { z } from "zod";
import { authenticate, requireAdmin } from "../auth/routes.js";
import type { JwtSettings } from "../auth/tokens.js";
import * as schemas from "./schemas.js";
import * as events from "./service.js";

const noQuery = z.strictObject({});
export function eventRoutes(settings?: JwtSettings) {
  const routes = Router();
  routes.use(authenticate(settings));
  routes.post("/", requireAdmin, async (req, res) => {
    noQuery.parse(req.query);
    const data = await events.createEvent(schemas.createSchema.parse(req.body));
    res.status(201).json({ data });
  });
  routes.get("/", async (req, res) => {
    noQuery.parse(req.query);
    z.undefined().parse(req.body);
    res.json({ data: await events.upcoming() });
  });
  routes.get("/search", async (req, res) => {
    z.undefined().parse(req.body);
    res.json({
      data: await events.upcoming(schemas.filtersSchema.parse(req.query)),
    });
  });
  routes.get("/admin", requireAdmin, async (req, res) => {
    noQuery.parse(req.query);
    z.undefined().parse(req.body);
    res.json({ data: await events.adminEvents() });
  });
  routes.put("/:id", requireAdmin, async (req, res) => {
    noQuery.parse(req.query);
    const id = schemas.eventId.parse(req.params.id);
    const data = await events.updateEvent(
      id,
      schemas.editSchema.parse(req.body),
    );
    res.json({ data });
  });
  routes.delete("/:id", requireAdmin, async (req, res) => {
    noQuery.parse(req.query);
    z.undefined().parse(req.body);
    const id = schemas.eventId.parse(req.params.id);
    res.json({ data: await events.deleteEvent(id) });
  });
  routes.post("/:id/add-seats", requireAdmin, async (req, res) => {
    noQuery.parse(req.query);
    const id = schemas.eventId.parse(req.params.id);
    const { seats } = schemas.addSeatsSchema.parse(req.body);
    res.json({ data: await events.addSeats(id, seats) });
  });
  const bookingSchema = z.strictObject({ tickets: z.int().positive() });
  routes.post("/:id/book", async (req, res) => {
    noQuery.parse(req.query);
    const eventId = schemas.eventId.parse(req.params.id);
    const { tickets } = bookingSchema.parse(req.body);
    const data = await bookTickets(req.user!.id, eventId, tickets);
    res.status(201).json({ data });
  });
  return routes;
}
