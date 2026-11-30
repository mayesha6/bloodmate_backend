import { Types } from "mongoose";

export enum NotificationType {
  BROADCAST = "BROADCAST",
  DIRECT_CONTACT = "DIRECT_CONTACT",
}

export enum DeliveryChannel {
  EMAIL = "EMAIL",
  PREVIEW = "PREVIEW",
}

export enum DeliveryStatus {
  SENT = "SENT",
  FAILED = "FAILED",
  SKIPPED = "SKIPPED",
}

export enum DonorResponse {
  PENDING = "PENDING",
  ACCEPTED = "ACCEPTED",
  DECLINED = "DECLINED",
}

export interface INotificationLog {
  _id?: Types.ObjectId;
  requestId: Types.ObjectId;
  seekerId: Types.ObjectId;
  donorId: Types.ObjectId;
  type: NotificationType;
  channel: DeliveryChannel;
  deliveryStatus: DeliveryStatus;
  donorResponse: DonorResponse;
  message?: string;
  phoneUnlocked: boolean;
  isRead: boolean;
  sentAt: Date;
  createdAt?: Date;
  updatedAt?: Date;
}
