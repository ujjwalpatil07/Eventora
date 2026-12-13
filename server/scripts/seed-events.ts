import { config } from "dotenv";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { environment } from "../src/config/env.js";
import { seedEvents } from "./demo.js";
config({ quiet: true });
const db = environment.pick({ MONGODB_URI: true }).safeParse(process.env);
if (process.env.NODE_ENV !== "development" || !db.success) {
  console.error(
    "Set NODE_ENV=development and a development MONGODB_URI before seeding.",
  );
  process.exitCode = 1;
} else {
  try {
    await connectDatabase(db.data.MONGODB_URI);
    console.log("Demo events added:", await seedEvents());
  } catch {
    console.error("Could not seed events. Check development database access.");
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}
