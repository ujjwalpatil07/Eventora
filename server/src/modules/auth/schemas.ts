import { z } from "zod";

export const signupSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z
    .string()
    .min(8)
    .refine((value) => Buffer.byteLength(value, "utf8") <= 72),
});
export type Signup = z.infer<typeof signupSchema>;
export const credentialsSchema = signupSchema.omit({ name: true });
export type Credentials = z.infer<typeof credentialsSchema>;
