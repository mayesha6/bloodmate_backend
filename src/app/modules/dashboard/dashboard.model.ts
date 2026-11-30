import { model, Schema } from "mongoose";
import { IModerationNote } from "./dashboard.interface";

const moderationNoteSchema = new Schema<IModerationNote>(
  {
    adminId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    targetType: {
      type: String,
      enum: ["USER", "BLOOD_REQUEST"],
      required: true,
    },
    targetId: { type: Schema.Types.ObjectId, required: true },
    note: { type: String, required: true, trim: true },
    actionTaken: { type: String, required: true, trim: true },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const ModerationNote = model<IModerationNote>(
  "ModerationNote",
  moderationNoteSchema
);
