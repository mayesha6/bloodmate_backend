import { model, Schema } from "mongoose";
import { BLOOD_GROUPS } from "../../utils/constant";
import {
  IBloodRequest,
  RequestStatus,
  RequestUrgency,
  ReviewStatus,
} from "./bloodRequest.interface";

const bloodRequestSchema = new Schema<IBloodRequest>(
  {
    seekerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    bloodGroup: { type: String, enum: BLOOD_GROUPS, required: true },
    bagsNeeded: { type: Number, required: true, min: 1, max: 10, default: 1 },
    urgency: {
      type: String,
      enum: Object.values(RequestUrgency),
      default: RequestUrgency.URGENT,
    },
    hospitalName: { type: String, required: true, trim: true },
    areaName: { type: String, required: true, trim: true },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point",
      },
      coordinates: {
        type: [Number],
        default: [90.4125, 23.8103],
      },
    },
    contactPhone: { type: String, required: true, trim: true },
    note: { type: String, trim: true },
    attachmentUrl: { type: String },
    attachmentPublicId: { type: String, select: false },
    rawText: { type: String },
    aiAssisted: { type: Boolean, default: false },
    status: {
      type: String,
      enum: Object.values(RequestStatus),
      default: RequestStatus.OPEN,
    },
    reviewStatus: {
      type: String,
      enum: Object.values(ReviewStatus),
      default: ReviewStatus.APPROVED,
    },
    flagReason: { type: String, trim: true },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

bloodRequestSchema.index({ location: "2dsphere" });
bloodRequestSchema.index({ seekerId: 1, status: 1, isDeleted: 1 });
bloodRequestSchema.index({ reviewStatus: 1, status: 1 });

export const BloodRequest = model<IBloodRequest>(
  "BloodRequest",
  bloodRequestSchema
);
