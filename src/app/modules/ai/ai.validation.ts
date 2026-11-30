import { z } from "zod";

export const parseRequestZodSchema = z.object({
  rawText: z
    .string()
    .min(5, "Please describe the blood requirement (at least 5 characters)")
    .max(1000),
});

export const updateAiLogZodSchema = z.object({
  confirmedByUser: z.boolean(),
});

export const AiValidation = {
  parseRequestZodSchema,
  updateAiLogZodSchema,
};
