import { Types } from "mongoose";

export interface IModerationNote {
  _id?: Types.ObjectId;
  adminId: Types.ObjectId;
  targetType: "USER" | "BLOOD_REQUEST";
  targetId: Types.ObjectId;
  note: string;
  actionTaken: string;
  createdAt?: Date;
  updatedAt?: Date;
}
