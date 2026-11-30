import { NextFunction, Request, Response } from "express";
import httpStatus from "http-status-codes";
import { JwtPayload } from "jsonwebtoken";
import passport from "passport";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { clearAuthCookie, setAuthCookie } from "../../utils/setCookie";
import { createUserTokens } from "../../utils/userTokens";
import { AuthServices } from "./auth.services";

const credentialsLogin = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    passport.authenticate("local", async (err: any, authData: any, info: any) => {
      if (err) {
        return next(new AppError(httpStatus.UNAUTHORIZED, String(err)));
      }

      if (!authData) {
        return next(
          new AppError(
            httpStatus.UNAUTHORIZED,
            info?.message || "Authentication failed"
          )
        );
      }

      const userDoc = authData.userDoc;
      const userTokens = createUserTokens(userDoc);
      setAuthCookie(res, userTokens);

      const safeUser = userDoc.toObject();
      delete safeUser.password;
      delete safeUser.picturePublicId;

      sendResponse(res, {
        success: true,
        statusCode: httpStatus.OK,
        message: "User Logged In Successfully",
        data: {
          user: safeUser,
          ...userTokens,
        },
      });
    })(req, res, next);
  }
);

const getNewAccessToken = catchAsync(async (req: Request, res: Response) => {
  const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!refreshToken) {
    throw new AppError(
      httpStatus.UNAUTHORIZED,
      "No refresh token received in cookies"
    );
  }

  const tokenInfo = await AuthServices.getNewAccessToken(String(refreshToken));
  setAuthCookie(res, tokenInfo);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "New Access Token Retrieved Successfully",
    data: tokenInfo,
  });
});

const logout = catchAsync(async (_req: Request, res: Response) => {
  clearAuthCookie(res);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "User Logged Out Successfully",
    data: null,
  });
});

const changePassword = catchAsync(async (req: Request, res: Response) => {
  const { oldPassword, newPassword, confirmPassword } = req.body;
  const decodedToken = req.user as JwtPayload;

  await AuthServices.changePassword(
    oldPassword,
    newPassword,
    confirmPassword,
    decodedToken
  );

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Password Changed Successfully",
    data: null,
  });
});

const resetPassword = catchAsync(async (req: Request, res: Response) => {
  const { email, newPassword, confirmPassword, resetToken } = req.body;
  const token =
    resetToken ||
    (req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]
      : undefined);

  await AuthServices.resetPassword(email, newPassword, confirmPassword, token);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Password reset successfully",
    data: null,
  });
});

const setPassword = catchAsync(async (req: Request, res: Response) => {
  const decodedToken = req.user as JwtPayload;
  await AuthServices.setPassword(String(decodedToken.userId), req.body.password);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Password Set Successfully",
    data: null,
  });
});

const forgotPassword = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthServices.forgotPassword(req.body.email);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "OTP sent successfully",
    data: result.devOtp ? { devOtp: result.devOtp } : null,
  });
});

const googleCallbackController = catchAsync(
  async (req: Request, res: Response) => {
    let redirectTo = req.query.state ? String(req.query.state) : "";
    if (redirectTo.startsWith("/")) {
      redirectTo = redirectTo.slice(1);
    }

    const user = req.user;
    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, "User Not Found");
    }

    const tokenInfo = createUserTokens({
      _id: user.userId as any,
      email: user.email,
      role: user.role as any,
    });

    setAuthCookie(res, tokenInfo);

    const baseRedirect = envVars.FRONTEND_URL.replace(/\/$/, "");
    res.redirect(`${baseRedirect}/${redirectTo}`);
  }
);

export const AuthControllers = {
  credentialsLogin,
  getNewAccessToken,
  logout,
  changePassword,
  setPassword,
  forgotPassword,
  resetPassword,
  googleCallbackController,
};
