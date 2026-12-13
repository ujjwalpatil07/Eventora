import { Event } from "../src/modules/events/event.js";
import { createSchema } from "../src/modules/events/schemas.js";

const shows = [
  ["JAZZ", "Jazz by the Lake", "Ulsoor Lake, Bengaluru", "Concert", 75000, 52],
  [
    "DESIGN",
    "Design Assembly",
    "India Habitat Centre, Delhi",
    "Conference",
    149900,
    124,
  ],
  ["RUN", "Marine Drive 10K", "Marine Drive, Mumbai", "Sports", 45000, 18],
  [
    "PLAY",
    "A Midsummer Night’s Dream",
    "Prithvi Theatre, Mumbai",
    "Theatre",
    60000,
    0,
  ],
  ["CRAFT", "Clay and Coffee", "Banjara Hills, Hyderabad", "Other", 95000, 9],
  [
    "INDIE",
    "Indie After Hours",
    "Phoenix Marketcity, Pune",
    "Concert",
    129900,
    67,
  ],
  ["DEV", "Open Source Saturday", "Tidel Park, Chennai", "Conference", 0, 90],
  [
    "CUP",
    "City Football Cup",
    "Salt Lake Stadium, Kolkata",
    "Sports",
    35000,
    230,
  ],
  [
    "STAGE",
    "The Last Letter",
    "Ranga Shankara, Bengaluru",
    "Theatre",
    49900,
    32,
  ],
] as const;

export async function seedEvents() {
  let inserted = 0;
  const now = new Date();
  for (const [
    index,
    [code, name, venue, category, ticketPricePaise, availableSeats],
  ] of shows.entries()) {
    const start = new Date(now);
    start.setUTCDate(now.getUTCDate() + 3 + index * 3);
    start.setUTCHours(
      code === "RUN" ? 1 : category === "Conference" ? 4 : 13,
      0,
      0,
      0,
    );
    if (code === "DEV")
      start.setUTCDate(start.getUTCDate() + ((6 - start.getUTCDay() + 7) % 7));
    const input = createSchema.parse({
      eventCode: "DEMO-" + code,
      name,
      venue,
      category,
      dateTime: start.toISOString(),
      ticketPricePaise,
      availableSeats,
    });
    // Even a soft-deleted code stays reserved. Disable automatic updatedAt on a match.
    const result = await Event.updateOne(
      { eventCode: input.eventCode },
      { $setOnInsert: { ...input, createdAt: now, updatedAt: now } },
      { upsert: true, timestamps: false },
    );
    inserted += result.upsertedCount;
  }
  return inserted;
}
