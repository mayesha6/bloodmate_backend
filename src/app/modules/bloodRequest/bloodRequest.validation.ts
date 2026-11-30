import { z } from "zod";
import { BLOOD_GROUPS } from "../../utils/constant";
import {
  RequestStatus,
  RequestUrgency,
  ReviewStatus,
} from "./bloodRequest.interface";

export const createBloodRequestZodSchema = z.object({
  bloodGroup: z.enum(BLOOD_GROUPS),
  bagsNeeded: z.number().int().min(1).max(10).optional().default(1),
  urgency: z
    .enum([RequestUrgency.CRITICAL, RequestUrgency.URGENT, RequestUrgency.NORMAL])
    .optional()
    .default(RequestUrgency.URGENT),
  hospitalName: z.string().min(2, "Hospital or location is required").max(150),
  areaName: z.string().min(2, "Area name is required").max(120),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  radiusKm: z.number().min(1).max(50).optional().default(10),
  contactPhone: z.string().min(7, "Contact phone is required").max(20),
  note: z.string().max(500).optional(),
  rawText: z.string().max(1000).optional(),
  aiAssisted: z.boolean().optional().default(false),
});

export const updateBloodRequestZodSchema = z.object({
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  bagsNeeded: z.number().int().min(1).max(10).optional(),
  urgency: z
    .enum([RequestUrgency.CRITICAL, RequestUrgency.URGENT, RequestUrgency.NORMAL])
    .optional(),
  hospitalName: z.string().min(2).max(150).optional(),
  areaName: z.string().min(2).max(120).optional(),
  contactPhone: z.string().min(7).max(20).optional(),
  note: z.string().max(500).optional(),
  status: z
    .enum([
      RequestStatus.OPEN,
      RequestStatus.MATCHED,
      RequestStatus.FULFILLED,
      RequestStatus.CANCELLED,
    ])
    .optional(),
});

export const reviewBloodRequestZodSchema = z.object({
  reviewStatus: z.enum([
    ReviewStatus.APPROVED,
    ReviewStatus.NEEDS_REVIEW,
    ReviewStatus.REJECTED,
  ]),
  flagReason: z.string().max(300).optional(),
});

export const BloodRequestValidation = {
  createBloodRequestZodSchema,
  updateBloodRequestZodSchema,
  reviewBloodRequestZodSchema,
};
