import { z } from "zod";

export const categories = [
  "Concert",
  "Conference",
  "Sports",
  "Theatre",
  "Other",
] as const;
const categorySchema = z.string().trim().pipe(z.enum(categories));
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
  category: categorySchema,
  dateTime: instant.refine((value) => value.getTime() > Date.now()),
  ticketPricePaise: z.int().nonnegative(),
  availableSeats: z.int().nonnegative(),
});
export type CreateEvent = z.infer<typeof createSchema>;
const price = z
  .string()
  .trim()
  .regex(/^\d+$/)
  .transform(Number)
  .pipe(z.int().nonnegative());
const searchText = text.refine((value) => !value.includes("\0"));
export const filtersSchema = z
  .strictObject({
    name: searchText.optional(),
    venue: searchText.optional(),
    category: categorySchema.optional(),
    from: instant.optional(),
    to: instant.optional(),
    minPricePaise: price.optional(),
    maxPricePaise: price.optional(),
  })
  .refine(({ from, to }) => !from || !to || from <= to)
  .refine(
    ({ minPricePaise: min, maxPricePaise: max }) =>
      min === undefined || max === undefined || min <= max,
  );
export type Filters = z.infer<typeof filtersSchema>;
export const eventId = z.string().regex(/^[a-fA-F0-9]{24}$/);
export const editSchema = createSchema
  .omit({ availableSeats: true })
  .extend({ dateTime: instant });
export type EditEvent = z.infer<typeof editSchema>;
export const addSeatsSchema = z.strictObject({ seats: z.int().positive() });
