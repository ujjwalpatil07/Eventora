import { issueToken, type JwtSettings } from "./tokens.js";
import { signupSchema, type Signup, type Credentials } from "./schemas.js";
import bcrypt from "bcrypt";
import { HttpError } from "../../middleware/errors.js";
import { User, publicUser } from "./user.js";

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

export async function login(
  { email, password }: Credentials,
  settings: JwtSettings,
) {
  const user = await User.findOne({ email }).select("+passwordHash");
  // Keep the bcrypt work comparable even for unknown addresses.
  if (!user) await bcrypt.hash(password, 12);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(
      401,
      "INVALID_CREDENTIALS",
      "Invalid email or password",
    );
  }
  return {
    user: publicUser(user),
    ...issueToken(user._id.toString(), settings),
  };
}

export async function seedAdmin(input: unknown) {
  const { name, email, password } = signupSchema.parse(input);
  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date();
  // Only insert new accounts. Even timestamps must stay unchanged on a match.
  const account = await User.findOneAndUpdate(
    { email },
    {
      $setOnInsert: {
        name,
        email,
        passwordHash,
        role: "ADMIN",
        createdAt: now,
        updatedAt: now,
      },
    },
    { upsert: true, returnDocument: "after", timestamps: false },
  );
  if (account.role !== "ADMIN")
    throw new HttpError(
      409,
      "EMAIL_TAKEN",
      "Refusing to promote an existing user.",
    );
  return publicUser(account);
}
