import { model, Schema, type InferSchemaType } from "mongoose";

const schema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["USER", "ADMIN"] as const,
      required: true,
      default: "USER",
    },
  },
  { timestamps: true },
);

export const User = model("User", schema);
export function publicUser(
  user: InferSchemaType<typeof schema> & { _id: unknown },
) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}
