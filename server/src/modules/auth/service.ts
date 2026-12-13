import bcrypt from "bcrypt";
import { HttpError } from "../../middleware/errors.js";
import { User, publicUser } from "./user.js";
import type { Signup } from "./schemas.js";

export async function register({ name, email, password }: Signup) {
  const passwordHash = await bcrypt.hash(password, 12);
  try {
    const user = await User.create({ name, email, passwordHash });
    return publicUser(user);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === 11000) {
      throw new HttpError(409, "EMAIL_TAKEN", "Email is already registered");
    }
    throw error;
  }
}
