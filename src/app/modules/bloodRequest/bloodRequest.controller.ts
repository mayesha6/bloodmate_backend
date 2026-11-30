import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { BloodRequestServices } from "./bloodRequest.services";

const createBloodRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.createBloodRequest(
    String(req.user!.userId),
    req.body,
    req.file
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Blood request created successfully",
    data: result,
  });
});

const getAllBloodRequests = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.getAllBloodRequests(
    req.query,
    req.user
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Blood requests retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getMyBloodRequests = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.getMyBloodRequests(
    String(req.user!.userId)
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "My blood requests retrieved successfully",
    data: result,
  });
});

const getSingleBloodRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.getSingleBloodRequest(
    req.params.id,
    req.user
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Blood request retrieved successfully",
    data: result,
  });
});

const updateBloodRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.updateBloodRequest(
    req.params.id,
    req.user!,
    req.body,
    req.file
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Blood request updated successfully",
    data: result,
  });
});

const reviewBloodRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.reviewBloodRequest(
    req.params.id,
    req.body.reviewStatus,
    req.body.flagReason
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Blood request review status updated",
    data: result,
  });
});

const deleteBloodRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await BloodRequestServices.deleteBloodRequest(
    req.params.id,
    req.user!
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Blood request deleted successfully",
    data: result,
  });
});

export const BloodRequestControllers = {
  createBloodRequest,
  getAllBloodRequests,
  getMyBloodRequests,
  getSingleBloodRequest,
  updateBloodRequest,
  reviewBloodRequest,
  deleteBloodRequest,
};
