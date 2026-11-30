import bcrypt from "bcryptjs";
import httpStatus from "http-status-codes";
import jwt, { JwtPayload } from "jsonwebtoken";
import { envVars } from "../../config/env";
import {
  redisGet,
  redisGetDel,
  redisSetEx,
} from "../../config/redis.config";
import AppError from "../../errorHelpers/AppError";
import { sendEmail } from "../../utils/sendEmail";
import { createNewAccessTokenWithRefreshToken } from "../../utils/userTokens";
import { generateOtp } from "../otp/otp.service";
import { IAuthProvider, IsActive } from "../user/user.interface";
import { User } from "../user/user.model";

const getNewAccessToken = async (refreshToken: string) => {
  const accessToken = await createNewAccessTokenWithRefreshToken(refreshToken);
  return { accessToken };
};

const resetPassword = async (
  email: string | undefined,
  newPassword: string,
  confirmPassword: string,
  token?: string
) => {
  if (newPassword !== confirmPassword) {
    throw new AppError(httpStatus.BAD_REQUEST, "Passwords do not match");
  }
  if (!token) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      "Valid single-use reset token is required"
    );
  }

  let decoded: any;
  try {
    decoded = jwt.verify(token, envVars.JWT_PASSWORD_RESET_SECRET);
  } catch {
    throw new AppError(httpStatus.UNAUTHORIZED, "Invalid or expired reset token");
  }

  if (decoded.purpose !== "password_reset" || !decoded.tokenId) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Invalid token purpose");
  }

  if (
    decoded.email &&
    email &&
    String(decoded.email).toLowerCase() !== email.toLowerCase()
  ) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Reset token email mismatch");
  }

  const redisKey = `resetToken:${decoded.tokenId}`;
  const isTokenInRedis = await redisGetDel(redisKey);

  if (!isTokenInRedis) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      "Reset token has already been used or expired"
    );
  }

  const verifiedEmail = String(decoded.email || email).toLowerCase();
  const user = await User.findOne({ email: verifiedEmail }).select("+password");

  if (!user) throw new AppError(httpStatus.NOT_FOUND, "User not found");
  if (!user.isVerified) {
    throw new AppError(httpStatus.UNAUTHORIZED, "User not verified");
  }
  if (user.isDeleted) {
    throw new AppError(httpStatus.BAD_REQUEST, "User is deleted");
  }
  if (
    user.isActive === IsActive.BLOCKED ||
    user.isActive === IsActive.INACTIVE
  ) {
    throw new AppError(httpStatus.BAD_REQUEST, `User is ${user.isActive}`);
  }

  user.password = await bcrypt.hash(
    newPassword,
    Number(envVars.BCRYPT_SALT_ROUND || 10)
  );
  await user.save();

  return null;
};

const forgotPassword = async (email: string) => {
  const normalizedEmail = email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) throw new AppError(httpStatus.NOT_FOUND, "User not found");
  if (!user.isVerified) {
    throw new AppError(httpStatus.UNAUTHORIZED, "User not verified");
  }
  if (user.isDeleted) {
    throw new AppError(httpStatus.BAD_REQUEST, "User is deleted");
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
  await redisSetEx(redisKey, otp, 120);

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
    channel: emailResult.channel,
    devOtp: envVars.NODE_ENV !== "production" ? otp : undefined,
  };
};

const setPassword = async (userId: string, plainPassword: string) => {
  const user = await User.findById(userId).select("+password");

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  if (
    user.password &&
    user.auths?.some((providerObj) => providerObj.provider === "google")
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "You have already set your password. Use change-password to update it."
    );
  }

  const hashedPassword = await bcrypt.hash(
    plainPassword,
    Number(envVars.BCRYPT_SALT_ROUND || 10)
  );

  const credentialProvider: IAuthProvider = {
    provider: "credentials",
    providerId: user.email,
  };

  user.password = hashedPassword;
  const hasCredentials = user.auths?.some((a) => a.provider === "credentials");
  if (!hasCredentials) {
    user.auths = [...(user.auths || []), credentialProvider];
  }

  await user.save();
  return null;
};

const changePassword = async (
  oldPassword: string,
  newPassword: string,
  confirmPassword: string,
  decodedToken: JwtPayload
) => {
  if (newPassword !== confirmPassword) {
    throw new AppError(httpStatus.BAD_REQUEST, "Passwords do not match");
  }

  const user = await User.findById(decodedToken.userId).select("+password");
  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }
  if (!user.password) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "No password is set yet. Use set-password first."
    );
  }

  const isOldPasswordMatch = await bcrypt.compare(oldPassword, user.password);
  if (!isOldPasswordMatch) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Old password does not match");
  }

  user.password = await bcrypt.hash(
    newPassword,
    Number(envVars.BCRYPT_SALT_ROUND || 10)
  );
  await user.save();
  return null;
};

export const AuthServices = {
  getNewAccessToken,
  changePassword,
  setPassword,
  forgotPassword,
  resetPassword,
};
