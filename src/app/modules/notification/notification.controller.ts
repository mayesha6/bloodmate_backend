import { Request, Response } from "express";
import httpStatus from "http-status-codes";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { NotificationServices } from "./notification.services";

const createNotification = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationServices.createNotification(
    String(req.user!.userId),
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "Donor notification dispatched successfully",
    data: result,
  });
});

const getAllNotifications = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationServices.getAllNotifications(req.query);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Notifications retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});

const getMyIncomingNotifications = catchAsync(
  async (req: Request, res: Response) => {
    const result = await NotificationServices.getMyIncomingNotifications(
      String(req.user!.userId)
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Incoming donor requests retrieved successfully",
      data: result,
    });
  }
);

const getSingleNotification = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationServices.getSingleNotification(
    req.params.id,
    req.user!
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Notification retrieved successfully",
    data: result,
  });
});

const respondToNotification = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationServices.respondToNotification(
    req.params.id,
    String(req.user!.userId),
    req.body.donorResponse
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: `Response recorded: ${req.body.donorResponse}`,
    data: result,
  });
});

const updateNotification = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationServices.updateNotification(
    req.params.id,
    req.user!,
    req.body
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Notification updated successfully",
    data: result,
  });
});

const deleteNotification = catchAsync(async (req: Request, res: Response) => {
  const result = await NotificationServices.deleteNotification(
    req.params.id,
    req.user!
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Notification deleted successfully",
    data: result,
  });
});

export const NotificationControllers = {
  createNotification,
  getAllNotifications,
  getMyIncomingNotifications,
  getSingleNotification,
  respondToNotification,
  updateNotification,
  deleteNotification,
};
