import { model, Schema } from "mongoose";

const amount = {
  type: Number,
  required: true,
  immutable: true,
  min: 0,
  validate: Number.isSafeInteger,
} as const;

const schema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    eventId: {
      type: Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      immutable: true,
    },
    tickets: { ...amount, min: 1 },
    unitPricePaise: amount,
    totalPricePaise: amount,
    status: {
      type: String,
      enum: ["confirmed", "cancelled"] as const,
      default: "confirmed",
      required: true,
    },
    bookedAt: { type: Date, required: true, immutable: true },
    cancelledAt: { type: Date, default: null },
  },
  {
    toJSON: {
      versionKey: false,
      transform(_doc, { _id, ...fields }) {
        return { id: String(_id), ...fields };
      },
    },
  },
);
schema.index({ userId: 1, bookedAt: -1 });
schema.index({ eventId: 1, status: 1 });
export const Booking = model("Booking", schema);
