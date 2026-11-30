import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { sendEmail } from "../../utils/sendEmail";
import { RequestStatus } from "../bloodRequest/bloodRequest.interface";
import { BloodRequest } from "../bloodRequest/bloodRequest.model";
import { IsActive, Role } from "../user/user.interface";
import { User } from "../user/user.model";
import { notificationSearchableFields } from "./notification.constant";
import {
  DeliveryChannel,
  DeliveryStatus,
  DonorResponse,
  INotificationLog,
  NotificationType,
} from "./notification.interface";
import { NotificationLog } from "./notification.model";

const createNotification = async (
  seekerId: string,
  payload: {
    requestId: string;
    donorId: string;
    type?: NotificationType;
    message?: string;
  }
) => {
  const [bloodRequest, donor] = await Promise.all([
    BloodRequest.findOne({ _id: payload.requestId, isDeleted: false }),
    User.findOne({
      _id: payload.donorId,
      isDeleted: false,
      isActive: IsActive.ACTIVE,
      isDonor: true,
    }),
  ]);

  if (!bloodRequest) {
    throw new AppError(httpStatus.NOT_FOUND, "Blood request not found");
  }
  if (!donor) {
    throw new AppError(httpStatus.NOT_FOUND, "Target donor not found or inactive");
  }

  const emailRes = await sendEmail({
    to: donor.email,
    subject: `Direct blood donation request (${bloodRequest.bloodGroup}) at ${bloodRequest.hospitalName}`,
    templateName: "bloodRequestAlert",
    templateData: {
      donorName: donor.name,
      bloodGroup: bloodRequest.bloodGroup,
      bagsNeeded: bloodRequest.bagsNeeded,
      hospitalName: bloodRequest.hospitalName,
      areaName: bloodRequest.areaName,
      urgency: bloodRequest.urgency,
      note: payload.message || bloodRequest.note,
      actionUrl: `${envVars.FRONTEND_URL}/requests/${bloodRequest._id}`,
    },
  });

  const log = await NotificationLog.create({
    requestId: bloodRequest._id,
    seekerId: new Types.ObjectId(seekerId),
    donorId: donor._id,
    type: payload.type || NotificationType.DIRECT_CONTACT,
    channel: emailRes.channel as DeliveryChannel,
    deliveryStatus: emailRes.deliveryStatus as DeliveryStatus,
    donorResponse: DonorResponse.PENDING,
    message: payload.message,
    phoneUnlocked: false,
    sentAt: new Date(),
  });

  return log;
};

const getAllNotifications = async (query: Record<string, any>) => {
  const baseQuery = NotificationLog.find()
    .populate("requestId", "bloodGroup hospitalName areaName status")
    .populate("seekerId", "name email")
    .populate("donorId", "name bloodGroup areaName");

  const queryBuilder = new QueryBuilder<INotificationLog>(baseQuery, query)
    .filter()
    .search(notificationSearchableFields)
    .sort()
    .paginate();

  const data = await queryBuilder.build();
  const meta = await queryBuilder.getMeta();
  return { data, meta };
};

const getMyIncomingNotifications = async (donorId: string) => {
  const logs = await NotificationLog.find({
    donorId: new Types.ObjectId(donorId),
  })
    .populate(
      "requestId",
      "bloodGroup bagsNeeded urgency hospitalName areaName contactPhone note status"
    )
    .populate("seekerId", "name areaName")
    .sort({ createdAt: -1 })
    .lean();

  // Privacy gate: keep seeker's contactPhone hidden until donor explicitly accepts
  return logs.map((log: any) => {
    const reqInfo = log.requestId ? { ...log.requestId } : null;
    if (reqInfo && !log.phoneUnlocked) {
      reqInfo.contactPhone = undefined;
      reqInfo.phoneHidden = true;
    }
    return {
      ...log,
      requestId: reqInfo,
    };
  });
};

const getSingleNotification = async (
  id: string,
  caller: { userId: Types.ObjectId | string; role: string }
) => {
  const log = await NotificationLog.findById(id)
    .populate(
      "requestId",
      "bloodGroup bagsNeeded urgency hospitalName areaName contactPhone note status"
    )
    .populate("seekerId", "name email areaName")
    .populate("donorId", "name email phone bloodGroup areaName")
    .lean();

  if (!log) {
    throw new AppError(httpStatus.NOT_FOUND, "Notification not found");
  }

  const isAdmin =
    caller.role === Role.ADMIN || caller.role === Role.SUPER_ADMIN;
  const seekerObj: any = log.seekerId;
  const donorObj: any = log.donorId;
  const isParticipant =
    String(seekerObj?._id || seekerObj) === String(caller.userId) ||
    String(donorObj?._id || donorObj) === String(caller.userId);

  if (!isAdmin && !isParticipant) {
    throw new AppError(httpStatus.FORBIDDEN, "Access denied to this notification");
  }

  if (!isAdmin && !log.phoneUnlocked) {
    if (log.requestId && typeof log.requestId === "object") {
      (log.requestId as any).contactPhone = undefined;
    }
    if (log.donorId && typeof log.donorId === "object") {
      (log.donorId as any).phone = undefined;
    }
  }

  return log;
};

const respondToNotification = async (
  id: string,
  donorId: string,
  donorResponse: DonorResponse
) => {
  const log = await NotificationLog.findById(id);
  if (!log) {
    throw new AppError(httpStatus.NOT_FOUND, "Notification not found");
  }
  if (String(log.donorId) !== String(donorId)) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You can only respond to notifications addressed to you"
    );
  }

  log.donorResponse = donorResponse;
  log.isRead = true;
  log.phoneUnlocked = donorResponse === DonorResponse.ACCEPTED;
  await log.save();

  if (donorResponse === DonorResponse.ACCEPTED) {
    const [updatedRequest, seeker, donor] = await Promise.all([
      BloodRequest.findByIdAndUpdate(
        log.requestId,
        { status: RequestStatus.MATCHED },
        { new: true }
      ).lean(),
      User.findById(log.seekerId).select("name email").lean(),
      User.findById(log.donorId).select("name phone bloodGroup").lean(),
    ]);

    if (seeker && updatedRequest && donor) {
      await sendEmail({
        to: seeker.email,
        subject: `A donor accepted your ${updatedRequest.bloodGroup} blood request!`,
        templateName: "donorAccepted",
        templateData: {
          seekerName: seeker.name,
          donorName: donor.name,
          donorPhone: donor.phone,
          bloodGroup: updatedRequest.bloodGroup,
          hospitalName: updatedRequest.hospitalName,
        },
      });
    }
  }

  return log;
};

const updateNotification = async (
  id: string,
  caller: { userId: Types.ObjectId | string; role: string },
  payload: Partial<INotificationLog>
) => {
  const log = await NotificationLog.findById(id);
  if (!log) {
    throw new AppError(httpStatus.NOT_FOUND, "Notification not found");
  }

  const isAdmin =
    caller.role === Role.ADMIN || caller.role === Role.SUPER_ADMIN;
  if (!isAdmin && String(log.donorId) !== String(caller.userId)) {
    throw new AppError(httpStatus.FORBIDDEN, "Not allowed to update this notification");
  }

  const updated = await NotificationLog.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).lean();

  return updated;
};

const deleteNotification = async (
  id: string,
  caller: { userId: Types.ObjectId | string; role: string }
) => {
  const log = await NotificationLog.findById(id);
  if (!log) {
    throw new AppError(httpStatus.NOT_FOUND, "Notification not found");
  }

  const isAdmin =
    caller.role === Role.ADMIN || caller.role === Role.SUPER_ADMIN;
  if (!isAdmin && String(log.seekerId) !== String(caller.userId)) {
    throw new AppError(httpStatus.FORBIDDEN, "Not allowed to delete this notification");
  }

  await NotificationLog.findByIdAndDelete(id);
  return log;
};

export const NotificationServices = {
  createNotification,
  getAllNotifications,
  getMyIncomingNotifications,
  getSingleNotification,
  respondToNotification,
  updateNotification,
  deleteNotification,
};
