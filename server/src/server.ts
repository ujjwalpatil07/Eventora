import { once } from "node:events";
import { config } from "dotenv";
import { createApp } from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { environment } from "./config/env.js";

async function start() {
  config({ quiet: true });
  const result = environment.safeParse(process.env);
  if (!result.success) {
    const keys = result.error.issues.map((issue) => issue.path.join("."));
    console.error("Invalid environment settings", keys.join(", "));
    process.exitCode = 1;
    return;
  }
  const env = result.data;
  await connectDatabase(env.MONGODB_URI);
  const server = createApp(env.CLIENT_ORIGIN, env).listen(env.PORT);
  await once(server, "listening");
  console.log(`[Server] Running on http://localhost:${env.PORT}`);

  function shutdown() {
    process.off("SIGINT", shutdown);
    process.off("SIGTERM", shutdown);
    server.close(() => {
      disconnectDatabase().catch(() => {
        console.error("Database shutdown failed");
        process.exitCode = 1;
      });
    });
  }
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

start().catch(async () => {
  console.error(
    "Startup failed. Check the port and MongoDB replica set configuration.",
  );
  process.exitCode = 1;
  await disconnectDatabase().catch(() =>
    console.error("Database shutdown failed"),
  );
});
