import { z } from "zod";

export const categories = [
  "Concert",
  "Conference",
  "Sports",
  "Theatre",
  "Other",
] as const;
const text = z.string().trim().min(1).max(150);
const instant = z
  .string()
  .trim()
  .pipe(z.iso.datetime({ offset: true }))
  .transform((value) => new Date(value))
  .pipe(z.date());
export const createSchema = z.strictObject({
  eventCode: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9-]{1,32}$/)
    .toUpperCase(),
  name: text,
  venue: text,
  category: z.enum(categories),
  dateTime: instant.refine((value) => value.getTime() > Date.now()),
  ticketPricePaise: z.int().nonnegative(),
  availableSeats: z.int().nonnegative(),
});
export type CreateEvent = z.infer<typeof createSchema>;
