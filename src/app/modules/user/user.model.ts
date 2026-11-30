import { model, Schema } from "mongoose";
import { BLOOD_GROUPS } from "../../utils/constant";
import { IsActive, IUser, Role } from "./user.interface";

const geoPointSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["Point"],
      default: "Point",
    },
    coordinates: {
      type: [Number],
      default: [90.4125, 23.8103], // Default Dhaka center [lng, lat]
    },
  },
  { _id: false }
);

const authProviderSchema = new Schema(
  {
    provider: { type: String, enum: ["google", "credentials"], required: true },
    providerId: { type: String, required: true },
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, select: false },
    phone: { type: String, trim: true },
    picture: { type: String },
    picturePublicId: { type: String, select: false },
    role: {
      type: String,
      enum: Object.values(Role),
      default: Role.USER,
    },
    isActive: {
      type: String,
      enum: Object.values(IsActive),
      default: IsActive.ACTIVE,
    },
    isVerified: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
    auths: { type: [authProviderSchema], default: [] },
    isDonor: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: false },
    bloodGroup: {
      type: String,
      enum: BLOOD_GROUPS,
    },
    areaName: { type: String, trim: true },
    location: {
      type: geoPointSchema,
      default: undefined,
    },
    preferredRadiusKm: { type: Number, default: 10, min: 1, max: 50 },
    showNeighborhoodOnly: { type: Boolean, default: true },
    emailAlertsEnabled: { type: Boolean, default: true },
    lastDonatedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

userSchema.index({ location: "2dsphere" });
userSchema.index({ bloodGroup: 1, isDonor: 1, isAvailable: 1, isDeleted: 1 });

export const User = model<IUser>("User", userSchema);
