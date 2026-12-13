import { Booking } from "../modules/bookings/booking.js";
import { Event } from "../modules/events/event.js";
import { User } from "../modules/auth/user.js";
import mongoose from "mongoose";

export async function connectDatabase(uri: string) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const hello = await mongoose.connection.db!.admin().command({ hello: 1 });
    if (!hello.setName) throw new Error("MongoDB replica set required");
    await Promise.all([User.init(), Event.init(), Booking.init()]);
    console.log("[Database] MongoDB connected successfully.");
  } catch (error) {
    await disconnectDatabase();
    throw error;
  }
}

export function disconnectDatabase() {
  return mongoose.disconnect();
}
