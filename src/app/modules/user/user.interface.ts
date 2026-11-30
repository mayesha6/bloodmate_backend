import { Types } from "mongoose";
import { TBloodGroup } from "../../utils/constant";

export enum Role {
  SUPER_ADMIN = "SUPER_ADMIN",
  ADMIN = "ADMIN",
  USER = "USER",
}

export enum IsActive {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  BLOCKED = "BLOCKED",
}

export interface IAuthProvider {
  provider: "google" | "credentials";
  providerId: string;
}

export interface IGeoPoint {
  type: "Point";
  coordinates: [number, number]; // [lng, lat]
}

export interface IUser {
  _id?: Types.ObjectId;
  name: string;
  email: string;
  password?: string;
  phone?: string;
  picture?: string;
  picturePublicId?: string;
  role: Role;
  isActive: IsActive;
  isVerified: boolean;
  isDeleted: boolean;
  deletedAt?: Date | null;
  auths: IAuthProvider[];
  isDonor: boolean;
  isAvailable: boolean;
  bloodGroup?: TBloodGroup;
  areaName?: string;
  location?: IGeoPoint;
  preferredRadiusKm: number;
  showNeighborhoodOnly: boolean;
  emailAlertsEnabled: boolean;
  lastDonatedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
