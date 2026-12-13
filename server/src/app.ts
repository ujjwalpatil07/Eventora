import { bookingRoutes } from "./modules/bookings/routes.js";
import { eventRoutes } from "./modules/events/routes.js";
import type { JwtSettings } from "./modules/auth/tokens.js";
import { authRoutes } from "./modules/auth/routes.js";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { handleError } from "./middleware/errors.js";

export function createApp(clientOrigin?: string, settings?: JwtSettings) {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: clientOrigin ? [clientOrigin] : false }));
  app.use(express.json({ limit: "32kb" }));

  app.use("/api/auth", authRoutes(settings));
  app.use("/api/events", eventRoutes(settings));
  app.use("/api/bookings", bookingRoutes(settings));
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use((_req, res) => {
    res
      .status(404)
      .json({ error: { code: "NOT_FOUND", message: "Route not found" } });
  });
  app.use(handleError);
  return app;
}
