import { z } from "zod";

export const environment = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]),
  PORT: z.coerce.number().int().min(1).max(65535),
  MONGODB_URI: z
    .string()
    .trim()
    .regex(/^mongodb(?:\+srv)?:\/\/[^\s/]+/),
  JWT_SECRET: z.string().trim().min(32),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d{0,6}[smhd]$/),
  CLIENT_ORIGIN: z
    .url({ protocol: /^https?$/ })
    .refine((value) => URL.canParse(value) && new URL(value).origin === value),
});
