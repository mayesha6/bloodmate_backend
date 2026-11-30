import { z } from "zod";
import { BLOOD_GROUPS } from "../../utils/constant";
import { IsActive, Role } from "./user.interface";

export const createUserZodSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phone: z.string().min(7).max(20).optional(),
  isDonor: z.boolean().optional().default(false),
  isAvailable: z.boolean().optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  areaName: z.string().min(2).max(120).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  preferredRadiusKm: z.number().min(1).max(50).optional(),
  showNeighborhoodOnly: z.boolean().optional(),
  lastDonatedAt: z.string().datetime().optional().nullable(),
});

export const updateMyProfileZodSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().min(7).max(20).optional(),
  isDonor: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
  bloodGroup: z.enum(BLOOD_GROUPS).optional(),
  areaName: z.string().min(2).max(120).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  preferredRadiusKm: z.number().min(1).max(50).optional(),
  showNeighborhoodOnly: z.boolean().optional(),
  emailAlertsEnabled: z.boolean().optional(),
  lastDonatedAt: z.string().datetime().optional().nullable(),
});

export const adminUpdateUserZodSchema = updateMyProfileZodSchema.extend({
  role: z.enum([Role.USER, Role.ADMIN, Role.SUPER_ADMIN]).optional(),
  isActive: z.enum([IsActive.ACTIVE, IsActive.INACTIVE, IsActive.BLOCKED]).optional(),
  isVerified: z.boolean().optional(),
});

export const UserValidation = {
  createUserZodSchema,
  updateMyProfileZodSchema,
  adminUpdateUserZodSchema,
};
