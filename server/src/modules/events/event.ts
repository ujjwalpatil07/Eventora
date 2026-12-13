import { Schema, model } from "mongoose";
import { categories, type CreateEvent } from "./schemas.js";

const count = {
  type: Number,
  required: true,
  min: 0,
  validate: Number.isSafeInteger,
} as const;
interface EventFields extends CreateEvent {
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}
const schema = new Schema<EventFields>(
  {
    eventCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      match: /^[A-Z0-9-]{1,32}$/,
    },
    name: { type: String, required: true, trim: true, maxlength: 150 },
    venue: { type: String, required: true, trim: true, maxlength: 150 },
    category: { type: String, required: true, enum: categories },
    dateTime: { type: Date, required: true, index: true },
    ticketPricePaise: count,
    availableSeats: count,
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(_doc, { _id, ...fields }) {
        return { id: String(_id), ...fields };
      },
    },
  },
);

export const Event = model("Event", schema);
