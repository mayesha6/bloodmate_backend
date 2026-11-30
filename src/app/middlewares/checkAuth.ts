import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status-codes";
import { envVars } from "../config/env";
import AppError from "../errorHelpers/AppError";
import { IsActive } from "../modules/user/user.interface";
import { User } from "../modules/user/user.model";
import { verifyToken } from "../utils/jwt";

export const checkAuth =
  (...authRoles: string[]) =>
  async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const bearerToken = req.headers.authorization?.startsWith("Bearer ")
        ? req.headers.authorization.split(" ")[1]
        : null;

      const accessToken = bearerToken || req.cookies?.accessToken;

      if (!accessToken) {
        throw new AppError(httpStatus.UNAUTHORIZED, "No token received");
      }

      const verifiedToken = verifyToken(accessToken, envVars.JWT_ACCESS_SECRET);
      const user = await User.findById(verifiedToken.userId);

      if (!user) {
        throw new AppError(httpStatus.NOT_FOUND, "User does not exist");
      }
      if (!user.isVerified) {
        throw new AppError(httpStatus.FORBIDDEN, "User email is not verified");
      }
      if (user.isDeleted) {
        throw new AppError(httpStatus.FORBIDDEN, "User account is deleted");
      }
      if (
        user.isActive === IsActive.BLOCKED ||
        user.isActive === IsActive.INACTIVE
      ) {
        throw new AppError(httpStatus.FORBIDDEN, `User account is ${user.isActive}`);
      }

      if (authRoles.length > 0 && !authRoles.includes(user.role)) {
        throw new AppError(
          httpStatus.FORBIDDEN,
          "You are not permitted to access this resource"
        );
      }

      req.user = {
        userId: user._id,
        email: user.email,
        role: user.role,
      };

      next();
    } catch (error) {
      next(error);
    }
  };
