import { Router } from "express";
import { rateLimiter } from "../../middlewares/rateLimiter";
import { validateRequest } from "../../middlewares/validateRequest";
import { OTPController } from "./otp.controller";
import { OtpValidation } from "./otp.validation";

const router = Router();

const otpLimiter = rateLimiter(
  15 * 60 * 1000,
  5,
  "Too many OTP requests. Please try again after 15 minutes."
);

router.post(
  "/verify-signup-otp",
  otpLimiter,
  validateRequest(OtpValidation.verifyOtpZodSchema),
  OTPController.verifySignupOtp
);

router.post(
  "/resend-otp",
  otpLimiter,
  validateRequest(OtpValidation.emailOnlyZodSchema),
  OTPController.resendOtp
);

router.post(
  "/forget-resend-otp",
  otpLimiter,
  validateRequest(OtpValidation.emailOnlyZodSchema),
  OTPController.resendForgotPasswordOtp
);

router.post(
  "/resend-restore-otp",
  otpLimiter,
  validateRequest(OtpValidation.emailOnlyZodSchema),
  OTPController.resendRestoreOtp
);

router.post(
  "/verify-restore-otp",
  otpLimiter,
  validateRequest(OtpValidation.verifyOtpZodSchema),
  OTPController.verifyRestoreOtp
);

router.post(
  "/verify-reset-password",
  otpLimiter,
  validateRequest(OtpValidation.verifyOtpZodSchema),
  OTPController.verifyResetOtp
);

export const OtpRoutes = router;
