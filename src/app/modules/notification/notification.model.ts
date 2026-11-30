import { model, Schema } from "mongoose";
import {
  DeliveryChannel,
  DeliveryStatus,
  DonorResponse,
  INotificationLog,
  NotificationType,
} from "./notification.interface";

const notificationLogSchema = new Schema<INotificationLog>(
  {
    requestId: {
      type: Schema.Types.ObjectId,
      ref: "BloodRequest",
      required: true,
    },
    seekerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    donorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: Object.values(NotificationType),
      default: NotificationType.BROADCAST,
    },
    channel: {
      type: String,
      enum: Object.values(DeliveryChannel),
      default: DeliveryChannel.PREVIEW,
    },
    deliveryStatus: {
      type: String,
      enum: Object.values(DeliveryStatus),
      default: DeliveryStatus.SENT,
    },
    donorResponse: {
      type: String,
      enum: Object.values(DonorResponse),
      default: DonorResponse.PENDING,
    },
    message: { type: String, trim: true },
    phoneUnlocked: { type: Boolean, default: false },
    isRead: { type: Boolean, default: false },
    sentAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

notificationLogSchema.index({ donorId: 1, donorResponse: 1, createdAt: -1 });
notificationLogSchema.index({ requestId: 1, donorId: 1 });

export const NotificationLog = model<INotificationLog>(
  "NotificationLog",
  notificationLogSchema
);
