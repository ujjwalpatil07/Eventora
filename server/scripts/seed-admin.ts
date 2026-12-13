import { config } from "dotenv";
import { connectDatabase, disconnectDatabase } from "../src/config/database.js";
import { environment } from "../src/config/env.js";
import { HttpError } from "../src/middleware/errors.js";
import { signupSchema } from "../src/modules/auth/schemas.js";
import { seedAdmin } from "../src/modules/auth/service.js";

config({ quiet: true });
const settings = environment.pick({ MONGODB_URI: true }).safeParse(process.env);
const credentials = signupSchema.safeParse({
  name: process.env.ADMIN_NAME,
  email: process.env.ADMIN_EMAIL,
  password: process.env.ADMIN_PASSWORD,
});

if (!settings.success || !credentials.success) {
  console.error(
    "Check MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD.",
  );
  process.exitCode = 1;
} else {
  try {
    await connectDatabase(settings.data.MONGODB_URI);
    await seedAdmin(credentials.data);
    console.log("Admin account ready. Existing credentials are unchanged.");
  } catch (error) {
    console.error(
      error instanceof HttpError
        ? error.message
        : "Admin provisioning failed. Check the replica set and permissions.",
    );
    process.exitCode = 1;
  } finally {
    await disconnectDatabase().catch(() => {
      console.error("Database shutdown failed");
      process.exitCode = 1;
    });
  }
}
