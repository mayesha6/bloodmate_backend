import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { AiServices } from "./ai.services";

const parseBloodRequest = catchAsync(async (req: Request, res: Response) => {
  const result = await AiServices.parseBloodRequestText(
    String(req.user!.userId),
    req.body.rawText
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Blood request details extracted. Please review before notifying donors.",
    data: result,
  });
});

const getAllLogs = catchAsync(async (req: Request, res: Response) => {
  const result = await AiServices.getAllLogs(req.query, req.user!);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "AI parse logs retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getSingleLog = catchAsync(async (req: Request, res: Response) => {
  const result = await AiServices.getSingleLog(req.params.id, req.user!);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "AI parse log retrieved successfully",
    data: result,
  });
});

const updateLog = catchAsync(async (req: Request, res: Response) => {
  const result = await AiServices.updateLog(
    req.params.id,
    req.user!,
    req.body.confirmedByUser
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "AI parse log updated successfully",
    data: result,
  });
});

const deleteLog = catchAsync(async (req: Request, res: Response) => {
  const result = await AiServices.deleteLog(req.params.id, req.user!);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "AI parse log deleted successfully",
    data: result,
  });
});

export const AiControllers = {
  parseBloodRequest,
  getAllLogs,
  getSingleLog,
  updateLog,
  deleteLog,
};
