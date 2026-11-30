import { Types } from "mongoose";
import { TBloodGroup } from "../../utils/constant";
import { RequestUrgency } from "../bloodRequest/bloodRequest.interface";

export interface IParsedBloodRequestData {
  bloodGroup: TBloodGroup | null;
  bagsNeeded: number;
  urgency: RequestUrgency;
  hospitalName: string | null;
  areaName: string | null;
  contactPhone: string | null;
  note: string;
}

export interface IAiParseLog {
  _id?: Types.ObjectId;
  userId: Types.ObjectId;
  rawText: string;
  extractedJson: IParsedBloodRequestData;
  modelName: string;
  confirmedByUser: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}
