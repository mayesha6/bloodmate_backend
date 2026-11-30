import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { DashboardServices } from "./dashboard.services";

const getStats = catchAsync(async (_req: Request, res: Response) => {
  const result = await DashboardServices.getDashboardStats();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Admin dashboard statistics retrieved successfully",
    data: result,
  });
});

const getFlaggedRequests = catchAsync(async (_req: Request, res: Response) => {
  const result = await DashboardServices.getFlaggedRequests();
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Flagged requests retrieved successfully",
    data: result,
  });
});

const createModerationNote = catchAsync(async (req: Request, res: Response) => {
  const result = await DashboardServices.createModerationNote(
    String(req.user!.userId),
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Moderation note created successfully",
    data: result,
  });
});

const getAllModerationNotes = catchAsync(async (req: Request, res: Response) => {
  const result = await DashboardServices.getAllModerationNotes(req.query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Moderation notes retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getSingleModerationNote = catchAsync(async (req: Request, res: Response) => {
  const result = await DashboardServices.getSingleModerationNote(req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Moderation note retrieved successfully",
    data: result,
  });
});

const updateModerationNote = catchAsync(async (req: Request, res: Response) => {
  const result = await DashboardServices.updateModerationNote(
    req.params.id,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Moderation note updated successfully",
    data: result,
  });
});

const deleteModerationNote = catchAsync(async (req: Request, res: Response) => {
  const result = await DashboardServices.deleteModerationNote(req.params.id);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Moderation note deleted successfully",
    data: result,
  });
});

export const DashboardControllers = {
  getStats,
  getFlaggedRequests,
  createModerationNote,
  getAllModerationNotes,
  getSingleModerationNote,
  updateModerationNote,
  deleteModerationNote,
};
