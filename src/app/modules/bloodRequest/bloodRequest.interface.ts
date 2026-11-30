import { Types } from "mongoose";
import { TBloodGroup } from "../../utils/constant";
import { IGeoPoint } from "../user/user.interface";

export enum RequestUrgency {
  CRITICAL = "CRITICAL",
  URGENT = "URGENT",
  NORMAL = "NORMAL",
}

export enum RequestStatus {
  OPEN = "OPEN",
  MATCHED = "MATCHED",
  FULFILLED = "FULFILLED",
  CANCELLED = "CANCELLED",
}

export enum ReviewStatus {
  APPROVED = "APPROVED",
  NEEDS_REVIEW = "NEEDS_REVIEW",
  REJECTED = "REJECTED",
}

export interface IBloodRequest {
  _id?: Types.ObjectId;
  seekerId: Types.ObjectId;
  bloodGroup: TBloodGroup;
  bagsNeeded: number;
  urgency: RequestUrgency;
  hospitalName: string;
  areaName: string;
  location?: IGeoPoint;
  contactPhone: string;
  note?: string;
  attachmentUrl?: string;
  attachmentPublicId?: string;
  rawText?: string;
  aiAssisted: boolean;
  status: RequestStatus;
  reviewStatus: ReviewStatus;
  flagReason?: string;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}
