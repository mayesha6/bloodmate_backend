import { z } from "zod";
import { DonorResponse, NotificationType } from "./notification.interface";

export const createNotificationZodSchema = z.object({
  requestId: z.string().min(10, "Valid requestId is required"),
  donorId: z.string().min(10, "Valid donorId is required"),
  type: z
    .enum([NotificationType.BROADCAST, NotificationType.DIRECT_CONTACT])
    .optional()
    .default(NotificationType.DIRECT_CONTACT),
  message: z.string().max(500).optional(),
});

export const respondNotificationZodSchema = z.object({
  donorResponse: z.enum([DonorResponse.ACCEPTED, DonorResponse.DECLINED]),
});

export const updateNotificationZodSchema = z.object({
  isRead: z.boolean().optional(),
  donorResponse: z
    .enum([DonorResponse.PENDING, DonorResponse.ACCEPTED, DonorResponse.DECLINED])
    .optional(),
});

export const NotificationValidation = {
  createNotificationZodSchema,
  respondNotificationZodSchema,
  updateNotificationZodSchema,
};
