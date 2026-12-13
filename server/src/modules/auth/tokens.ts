import jwt from "jsonwebtoken";
import type { z } from "zod";
import { environment } from "../../config/env.js";

export const jwtSettings = environment.pick({
  JWT_SECRET: true,
  JWT_EXPIRES_IN: true,
});
export type JwtSettings = z.infer<typeof jwtSettings>;

export function issueToken(id: string, settings: JwtSettings) {
  const token = jwt.sign({}, settings.JWT_SECRET, {
    algorithm: "HS256",
    subject: id,
    expiresIn: settings.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
  const { exp } = jwt.decode(token) as jwt.JwtPayload;
  return { token, expiresAt: new Date(exp! * 1000).toISOString() };
}
