import { model, Schema } from "mongoose";
import { IAiParseLog } from "./ai.interface";

const aiParseLogSchema = new Schema<IAiParseLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    rawText: { type: String, required: true },
    extractedJson: { type: Schema.Types.Mixed, required: true },
    modelName: { type: String, required: true },
    confirmedByUser: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const AiParseLog = model<IAiParseLog>("AiParseLog", aiParseLogSchema);
