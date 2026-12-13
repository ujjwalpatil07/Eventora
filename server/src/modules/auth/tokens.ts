import jwt from "jsonwebtoken";
import { z } from "zod";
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

const claims = z.object({
  sub: z.string().regex(/^[a-f0-9]{24}$/i),
  exp: z.number().int().positive(),
});

export function bearerSubject(
  header: string | undefined,
  settings: JwtSettings,
) {
  const token = header?.match(/^Bearer +([^\s]+)$/i)?.[1];
  if (!token) return;
  try {
    const payload = jwt.verify(token, settings.JWT_SECRET, {
      algorithms: ["HS256"],
    });
    return claims.safeParse(payload).data?.sub;
  } catch {
    return undefined;
  }
}
