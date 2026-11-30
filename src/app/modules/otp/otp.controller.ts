import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { OtpService } from "./otp.service";

const verifySignupOtp = catchAsync(async (req: Request, res: Response) => {
  const { email, otp } = req.body;
  const user = await OtpService.verifySignupOtp(email, otp);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "OTP verified successfully",
    data: {
      id: user._id,
      email: user.email,
      isVerified: user.isVerified,
    },
  });
});

const resendOtp = catchAsync(async (req: Request, res: Response) => {
  const { email } = req.body;
  const result = await OtpService.resendOtp(email);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: result.message,
    data: result.devOtp ? { devOtp: result.devOtp } : null,
  });
});

const verifyResetOtp = catchAsync(async (req: Request, res: Response) => {
  const { email, otp } = req.body;
  const result = await OtpService.verifyResetOtp(email, otp);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "OTP verified successfully",
    data: result,
  });
});

const resendForgotPasswordOtp = catchAsync(
  async (req: Request, res: Response) => {
    const { email } = req.body;
    const result = await OtpService.resendForgotPasswordOtp(email);

    sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: result.message,
      data: result.devOtp ? { devOtp: result.devOtp } : null,
    });
  }
);

const resendRestoreOtp = catchAsync(async (req: Request, res: Response) => {
  const { email } = req.body;
  const result = await OtpService.sendRestoreOtp(email);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: result.message,
    data: result.devOtp ? { devOtp: result.devOtp } : null,
  });
});

const verifyRestoreOtp = catchAsync(async (req: Request, res: Response) => {
  const { email, otp } = req.body;
  const user = await OtpService.verifyRestoreOtp(email, otp);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Account restored successfully",
    data: {
      id: user._id,
      email: user.email,
      isDeleted: user.isDeleted,
    },
  });
});

export const OTPController = {
  verifySignupOtp,
  resendOtp,
  verifyResetOtp,
  resendForgotPasswordOtp,
  resendRestoreOtp,
  verifyRestoreOtp,
};
