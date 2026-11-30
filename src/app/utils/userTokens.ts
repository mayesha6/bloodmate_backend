import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import { envVars } from "../config/env";
import AppError from "../errorHelpers/AppError";
import { IsActive, IUser } from "../modules/user/user.interface";
import { User } from "../modules/user/user.model";
import { generateToken, verifyToken } from "./jwt";

export const createUserTokens = (user: Partial<IUser>) => {
  const jwtPayload = {
    userId: user._id,
    email: user.email,
    role: user.role,
  };

  const accessToken = generateToken(
    jwtPayload,
    envVars.JWT_ACCESS_SECRET,
    envVars.JWT_ACCESS_EXPIRES
  );

  const refreshToken = generateToken(
    jwtPayload,
    envVars.JWT_REFRESH_SECRET,
    envVars.JWT_REFRESH_EXPIRES
  );

  return { accessToken, refreshToken };
};

export const createNewAccessTokenWithRefreshToken = async (
  refreshToken: string
): Promise<string> => {
  let verifiedRefreshToken: JwtPayload;

  try {
    verifiedRefreshToken = verifyToken(refreshToken, envVars.JWT_REFRESH_SECRET);
  } catch (error: any) {
    if (error?.name === "TokenExpiredError") {
      throw new AppError(httpStatus.UNAUTHORIZED, "Refresh token expired");
    }
    throw new AppError(httpStatus.UNAUTHORIZED, "Invalid refresh token");
  }

  const existingUser = await User.findOne({ email: verifiedRefreshToken.email });

  if (!existingUser) {
    throw new AppError(httpStatus.UNAUTHORIZED, "User does not exist");
  }
  if (
    existingUser.isActive === IsActive.BLOCKED ||
    existingUser.isActive === IsActive.INACTIVE
  ) {
    throw new AppError(httpStatus.UNAUTHORIZED, `User is ${existingUser.isActive}`);
  }
  if (existingUser.isDeleted) {
    throw new AppError(httpStatus.UNAUTHORIZED, "User is deleted");
  }

  const jwtPayload = {
    userId: existingUser._id,
    email: existingUser.email,
    role: existingUser.role,
  };

  return generateToken(
    jwtPayload,
    envVars.JWT_ACCESS_SECRET,
    envVars.JWT_ACCESS_EXPIRES
  );
};
