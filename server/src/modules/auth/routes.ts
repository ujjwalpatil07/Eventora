import { Router } from "express";
import { z } from "zod";
import { signupSchema } from "./schemas.js";
import { register } from "./service.js";

export function authRoutes() {
  const routes = Router();
  routes.post("/register", async (req, res) => {
    z.strictObject({}).parse(req.query);
    const data = await register(signupSchema.parse(req.body));
    res.status(201).json({ data });
  });
  return routes;
}
