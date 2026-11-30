import { z } from "zod";

export const emailOnlyZodSchema = z.object({
  email: z.string().email("Valid email is required"),
});

export const verifyOtpZodSchema = z.object({
  email: z.string().email("Valid email is required"),
  otp: z.union([z.string(), z.number()]).transform((val) => String(val).trim()),
});

export const OtpValidation = {
  emailOnlyZodSchema,
  verifyOtpZodSchema,
};
