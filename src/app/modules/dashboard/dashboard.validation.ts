import { z } from "zod";

export const createModerationNoteZodSchema = z.object({
  targetType: z.enum(["USER", "BLOOD_REQUEST"]),
  targetId: z.string().min(10),
  note: z.string().min(3).max(500),
  actionTaken: z.string().min(2).max(120),
});

export const updateModerationNoteZodSchema = z.object({
  note: z.string().min(3).max(500).optional(),
  actionTaken: z.string().min(2).max(120).optional(),
});

export const DashboardValidation = {
  createModerationNoteZodSchema,
  updateModerationNoteZodSchema,
};
