import crypto from "crypto";
import httpStatus from "http-status-codes";
import jwt from "jsonwebtoken";
import { envVars } from "../../config/env";
import {
  redisDel,
  redisGet,
  redisSetEx,
} from "../../config/redis.config";
import AppError from "../../errorHelpers/AppError";
import { sendEmail } from "../../utils/sendEmail";
import { IsActive, Role } from "../user/user.interface";
import { User } from "../user/user.model";

const OTP_TTL_SECONDS = 120; // 2 minutes (matching messanmarcus)
const RESET_TOKEN_TTL_SECONDS = 900; // 15 minutes

export const generateOtp = (length = 6): string => {
  return crypto.randomInt(10 ** (length - 1), 10 ** length).toString();
};

const sendSignupOtp = async (email: string, name: string) => {
  const normalizedEmail = email.toLowerCase();
  const otp = generateOtp();
  const redisKey = `otp:${normalizedEmail}`;

  await redisSetEx(redisKey, otp, OTP_TTL_SECONDS);

  const emailResult = await sendEmail({
    to: normalizedEmail,
    subject: "Your BloodMate Verification OTP",
    templateName: "otp",
    templateData: {
      name,
      otp,
      purposeLabel: "Account Verification",
      expiresMinutes: 2,
    },
  });

  return {
    channel: emailResult.channel,
    deliveryStatus: emailResult.deliveryStatus,
    devOtp: envVars.NODE_ENV !== "production" ? otp : undefined,
  };
};

const verifySignupOtp = async (email: string, otp: string | number) => {
  const normalizedEmail = email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }
  if (user.isDeleted) {
    throw new AppError(httpStatus.BAD_REQUEST, "User account is deleted");
  }

  const redisKey = `otp:${normalizedEmail}`;
  const storedOtp = await redisGet(redisKey);

  if (!storedOtp) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "OTP has expired or does not exist."
    );
  }
  if (String(storedOtp) !== String(otp)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid OTP");
  }

  await redisDel(redisKey);

  user.isVerified = true;
  await user.save();

  return user;
};

const resendOtp = async (email: string) => {
  const normalizedEmail = email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }
  if (user.isDeleted) {
    throw new AppError(httpStatus.BAD_REQUEST, "User account is deleted");
  }

  const otp = generateOtp();
  const redisKey = `otp:${normalizedEmail}`;
  await redisSetEx(redisKey, otp, OTP_TTL_SECONDS);

  const emailResult = await sendEmail({
    to: normalizedEmail,
    subject: "Your OTP Code",
    templateName: "otp",
    templateData: {
      name: user.name,
      otp,
      purposeLabel: "Account Verification",
      expiresMinutes: 2,
    },
  });

  return {
    message: "OTP resent successfully",
    channel: emailResult.channel,
    devOtp: envVars.NODE_ENV !== "production" ? otp : undefined,
  };
};

const verifyResetOtp = async (email: string, otp: string | number) => {
  const normalizedEmail = email.toLowerCase();
  const redisKey = `otp:reset:${normalizedEmail}`;
  const savedOtp = await redisGet(redisKey);

  if (!savedOtp) {
    throw new AppError(httpStatus.UNAUTHORIZED, "OTP expired or invalid");
  }
  if (String(savedOtp) !== String(otp)) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Invalid OTP");
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }
  if (user.isDeleted) {
    throw new AppError(httpStatus.BAD_REQUEST, "User account is deleted");
  }
  if (!user.isVerified) {
    throw new AppError(httpStatus.UNAUTHORIZED, "User is not verified");
  }

  const tokenId = crypto.randomUUID();
  const resetToken = jwt.sign(
    {
      email: normalizedEmail,
      userId: user._id,
      tokenId,
      purpose: "password_reset",
    },
    envVars.JWT_PASSWORD_RESET_SECRET,
    { expiresIn: "15m" }
  );

  await redisSetEx(
    `resetToken:${tokenId}`,
    normalizedEmail,
    RESET_TOKEN_TTL_SECONDS
  );
  await redisSetEx(
    `otp:reset:verified:${normalizedEmail}`,
    resetToken,
    RESET_TOKEN_TTL_SECONDS
  );
  await redisDel(redisKey);

  return { resetToken };
};

const resendForgotPasswordOtp = async (email: string) => {
  const normalizedEmail = email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }
  if (user.isDeleted) {
    throw new AppError(httpStatus.BAD_REQUEST, "User is deleted");
  }
  if (!user.isVerified) {
    throw new AppError(httpStatus.UNAUTHORIZED, "User not verified");
  }
  if (
    user.isActive === IsActive.BLOCKED ||
    user.isActive === IsActive.INACTIVE
  ) {
    throw new AppError(httpStatus.BAD_REQUEST, `User is ${user.isActive}`);
  }

  const redisKey = `otp:reset:${normalizedEmail}`;
  const existingOtp = await redisGet(redisKey);

  if (existingOtp) {
    throw new AppError(
      httpStatus.TOO_MANY_REQUESTS,
      "OTP already sent. Please wait 2 minutes."
    );
  }

  const otp = generateOtp();
  await redisSetEx(redisKey, otp, OTP_TTL_SECONDS);

  const emailResult = await sendEmail({
    to: normalizedEmail,
    subject: "Password Reset OTP",
    templateName: "otp",
    templateData: {
      name: user.name,
      otp,
      purposeLabel: "Password Reset",
      expiresMinutes: 2,
    },
  });

  return {
    message: "OTP resent successfully",
    channel: emailResult.channel,
    devOtp: envVars.NODE_ENV !== "production" ? otp : undefined,
  };
};

const sendRestoreOtp = async (email: string) => {
  const normalizedEmail = email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }
  if (!user.isDeleted) {
    throw new AppError(httpStatus.BAD_REQUEST, "Account is not deleted");
  }
  if (user.role === Role.SUPER_ADMIN || user.role === Role.ADMIN) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "Administrative accounts require administrative approval and cannot be restored via self-service OTP."
    );
  }

  const redisKey = `otp:restore:${normalizedEmail}`;
  const existingOtp = await redisGet(redisKey);

  if (existingOtp) {
    throw new AppError(
      httpStatus.TOO_MANY_REQUESTS,
      "Restoration OTP already sent. Please wait 2 minutes."
    );
  }

  const otp = generateOtp();
  await redisSetEx(redisKey, otp, OTP_TTL_SECONDS);

  await sendEmail({
    to: normalizedEmail,
    subject: "Account Restoration OTP - BloodMate",
    templateName: "otp",
    templateData: {
      name: user.name,
      otp,
      purposeLabel: "Account Restoration",
      expiresMinutes: 2,
    },
  });

  return {
    message: "Restoration OTP sent successfully",
    devOtp: envVars.NODE_ENV !== "production" ? otp : undefined,
  };
};

const verifyRestoreOtp = async (email: string, otp: string | number) => {
  const normalizedEmail = email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }
  if (!user.isDeleted) {
    throw new AppError(httpStatus.BAD_REQUEST, "Account is not deleted");
  }
  if (user.role === Role.SUPER_ADMIN || user.role === Role.ADMIN) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "Administrative accounts require administrative approval to restore."
    );
  }

  const redisKey = `otp:restore:${normalizedEmail}`;
  const storedOtp = await redisGet(redisKey);

  if (!storedOtp) {
    throw new AppError(httpStatus.BAD_REQUEST, "OTP has expired or does not exist.");
  }
  if (String(storedOtp) !== String(otp)) {
    throw new AppError(httpStatus.BAD_REQUEST, "Invalid OTP");
  }

  await redisDel(redisKey);

  user.isDeleted = false;
  user.deletedAt = null;
  user.isActive = IsActive.ACTIVE;
  await user.save();

  return user;
};

export const OtpService = {
  sendSignupOtp,
  verifySignupOtp,
  resendOtp,
  verifyResetOtp,
  resendForgotPasswordOtp,
  sendRestoreOtp,
  verifyRestoreOtp,
};
