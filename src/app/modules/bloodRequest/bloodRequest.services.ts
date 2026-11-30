import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import {
  deleteFromCloudinary,
  uploadBufferToCloudinary,
} from "../../config/cloudinary.config";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import {
  calculateDistanceKm,
  getDonationEligibility,
} from "../../utils/geoAndEligibility";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { sendEmail } from "../../utils/sendEmail";
import {
  DeliveryChannel,
  DeliveryStatus,
  DonorResponse,
  NotificationType,
} from "../notification/notification.interface";
import { NotificationLog } from "../notification/notification.model";
import { IsActive, Role } from "../user/user.interface";
import { User } from "../user/user.model";
import {
  bloodRequestSearchableFields,
  SUSPICIOUS_KEYWORDS,
} from "./bloodRequest.constant";
import {
  IBloodRequest,
  RequestStatus,
  ReviewStatus,
} from "./bloodRequest.interface";
import { BloodRequest } from "./bloodRequest.model";

const detectSuspiciousReason = (note?: string, rawText?: string): string | undefined => {
  const combined = `${note || ""} ${rawText || ""}`.toLowerCase();
  const matched = SUSPICIOUS_KEYWORDS.find((kw) => combined.includes(kw));
  return matched ? `Flagged for manual review (matched: "${matched}")` : undefined;
};

const maskPhonesInText = (text?: string): string | undefined => {
  if (!text) return text;
  return text.replace(/(?:\+?88)?01[3-9]\d{2}-?\d{6}/g, "[hidden until accepted]");
};

const createBloodRequest = async (
  seekerId: string,
  payload: Record<string, any>,
  file?: Express.Multer.File
) => {
  let attachmentUrl: string | undefined;
  let attachmentPublicId: string | undefined;

  if (file) {
    const uploaded = await uploadBufferToCloudinary(
      file.buffer,
      file.originalname,
      "bloodmate/requests"
    );
    attachmentUrl = uploaded.url;
    attachmentPublicId = uploaded.publicId;
  }

  const lat = typeof payload.lat === "number" ? payload.lat : 23.8103;
  const lng = typeof payload.lng === "number" ? payload.lng : 90.4125;
  const radiusKm = typeof payload.radiusKm === "number" ? payload.radiusKm : 10;

  const flagReason = detectSuspiciousReason(payload.note, payload.rawText);

  const created = await BloodRequest.create({
    seekerId: new Types.ObjectId(seekerId),
    bloodGroup: payload.bloodGroup,
    bagsNeeded: payload.bagsNeeded ?? 1,
    urgency: payload.urgency,
    hospitalName: payload.hospitalName,
    areaName: payload.areaName,
    location: { type: "Point", coordinates: [lng, lat] },
    contactPhone: payload.contactPhone,
    note: payload.note,
    attachmentUrl,
    attachmentPublicId,
    rawText: payload.rawText,
    aiAssisted: Boolean(payload.aiAssisted),
    status: RequestStatus.OPEN,
    reviewStatus: flagReason ? ReviewStatus.NEEDS_REVIEW : ReviewStatus.APPROVED,
    flagReason,
  });

  // Match eligible nearby donors (skip broadcasting if flagged for review)
  let notifiedCount = 0;
  if (!flagReason) {
    const candidates = await User.find({
      _id: { $ne: new Types.ObjectId(seekerId) },
      isDeleted: false,
      isActive: IsActive.ACTIVE,
      isVerified: true,
      isDonor: true,
      isAvailable: true,
      emailAlertsEnabled: true,
      bloodGroup: payload.bloodGroup,
    }).lean();

    const eligibleNearby = candidates.filter((donor) => {
      const eligibility = getDonationEligibility(donor.lastDonatedAt);
      if (!eligibility.isEligible) return false;
      const coords = donor.location?.coordinates;
      if (coords && coords.length === 2) {
        const dist = calculateDistanceKm(lat, lng, coords[1], coords[0]);
        return dist <= radiusKm;
      }
      return true;
    });

    await Promise.all(
      eligibleNearby.map(async (donor) => {
        const emailRes = await sendEmail({
          to: donor.email,
          subject: `Urgent ${created.bloodGroup} blood needed at ${created.hospitalName}`,
          templateName: "bloodRequestAlert",
          templateData: {
            donorName: donor.name,
            bloodGroup: created.bloodGroup,
            bagsNeeded: created.bagsNeeded,
            hospitalName: created.hospitalName,
            areaName: created.areaName,
            urgency: created.urgency,
            note: created.note,
            actionUrl: `${envVars.FRONTEND_URL}/requests/${created._id}`,
          },
        });

        await NotificationLog.create({
          requestId: created._id,
          seekerId: new Types.ObjectId(seekerId),
          donorId: donor._id,
          type: NotificationType.BROADCAST,
          channel: emailRes.channel as DeliveryChannel,
          deliveryStatus: emailRes.deliveryStatus as DeliveryStatus,
          donorResponse: DonorResponse.PENDING,
          phoneUnlocked: false,
        });
      })
    );

    notifiedCount = eligibleNearby.length;
  }

  return {
    request: created,
    matchedDonorsNotified: notifiedCount,
  };
};

const getAllBloodRequests = async (
  query: Record<string, any>,
  viewer?: { userId: Types.ObjectId | string; role: string }
) => {
  const isAdmin =
    viewer?.role === Role.ADMIN || viewer?.role === Role.SUPER_ADMIN;

  const baseFilter: Record<string, any> = { isDeleted: false };
  if (!isAdmin) {
    baseFilter.reviewStatus = { $ne: ReviewStatus.REJECTED };
  }

  const baseQuery = BloodRequest.find(baseFilter).populate(
    "seekerId",
    "name areaName"
  );

  const queryBuilder = new QueryBuilder<IBloodRequest>(baseQuery, query)
    .filter()
    .search(bloodRequestSearchableFields)
    .sort()
    .fields()
    .paginate();

  const rawData = await queryBuilder.build();
  const meta = await queryBuilder.getMeta();

  const data = rawData.map((reqDoc: any) => {
    const ownerId = reqDoc.seekerId?._id || reqDoc.seekerId;
    const isOwner = viewer && String(ownerId) === String(viewer.userId);
    if (isAdmin || isOwner) {
      return reqDoc;
    }
    return {
      ...reqDoc,
      contactPhone: undefined,
      note: maskPhonesInText(reqDoc.note),
      rawText: maskPhonesInText(reqDoc.rawText),
      phoneHidden: true,
    };
  });

  return { data, meta };
};

const getMyBloodRequests = async (seekerId: string) => {
  const requests = await BloodRequest.find({
    seekerId: new Types.ObjectId(seekerId),
    isDeleted: false,
  })
    .sort({ createdAt: -1 })
    .lean();

  const requestIds = requests.map((r) => r._id);
  const notifications = await NotificationLog.find({
    requestId: { $in: requestIds },
  })
    .populate("donorId", "name bloodGroup areaName phone")
    .lean();

  return requests.map((reqDoc) => {
    const reqLogs = notifications.filter(
      (n) => String(n.requestId) === String(reqDoc._id)
    );
    const acceptedDonors = reqLogs
      .filter((n) => n.donorResponse === DonorResponse.ACCEPTED)
      .map((n: any) => ({
        notificationId: n._id,
        donorId: n.donorId?._id,
        name: n.donorId?.name,
        bloodGroup: n.donorId?.bloodGroup,
        areaName: n.donorId?.areaName,
        phone: n.phoneUnlocked ? n.donorId?.phone : undefined,
      }));

    return {
      ...reqDoc,
      notifiedCount: reqLogs.length,
      acceptedDonors,
    };
  });
};

const getSingleBloodRequest = async (
  id: string,
  viewer?: { userId: Types.ObjectId | string; role: string }
) => {
  const reqDoc = await BloodRequest.findOne({ _id: id, isDeleted: false })
    .populate("seekerId", "name areaName email")
    .lean();

  if (!reqDoc) {
    throw new AppError(httpStatus.NOT_FOUND, "Blood request not found");
  }

  const isAdmin =
    viewer?.role === Role.ADMIN || viewer?.role === Role.SUPER_ADMIN;
  const seekerObj: any = reqDoc.seekerId;
  const isOwner = viewer && String(seekerObj?._id || seekerObj) === String(viewer.userId);

  let hasAccepted = false;
  if (viewer && !isOwner && !isAdmin) {
    const acceptedLog = await NotificationLog.findOne({
      requestId: reqDoc._id,
      donorId: new Types.ObjectId(String(viewer.userId)),
      donorResponse: DonorResponse.ACCEPTED,
      phoneUnlocked: true,
    }).lean();
    hasAccepted = Boolean(acceptedLog);
  }

  const notifications = await NotificationLog.find({ requestId: reqDoc._id })
    .populate("donorId", "name bloodGroup areaName phone")
    .lean();

  const myLog = viewer
    ? notifications.find(
        (n: any) => String(n.donorId?._id || n.donorId) === String(viewer.userId)
      )
    : undefined;

  const acceptedDonors = notifications
    .filter((n) => n.donorResponse === DonorResponse.ACCEPTED)
    .map((n: any) => ({
      notificationId: n._id,
      donorId: n.donorId?._id,
      name: n.donorId?.name,
      areaName: n.donorId?.areaName,
      phone: isOwner || isAdmin ? n.donorId?.phone : undefined,
    }));

  const canViewPhone = isAdmin || isOwner || hasAccepted;

  return {
    ...reqDoc,
    contactPhone: canViewPhone ? reqDoc.contactPhone : undefined,
    note: canViewPhone ? reqDoc.note : maskPhonesInText(reqDoc.note),
    rawText: canViewPhone ? reqDoc.rawText : maskPhonesInText(reqDoc.rawText),
    phoneHidden: !canViewPhone,
    notifiedCount: notifications.length,
    acceptedDonors,
    myNotification: myLog
      ? {
          _id: myLog._id,
          donorResponse: myLog.donorResponse,
          phoneUnlocked: myLog.phoneUnlocked,
        }
      : null,
  };
};

const updateBloodRequest = async (
  id: string,
  caller: { userId: Types.ObjectId | string; role: string },
  payload: Record<string, any>,
  file?: Express.Multer.File
) => {
  const existing = await BloodRequest.findOne({ _id: id, isDeleted: false }).select(
    "+attachmentPublicId"
  );
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, "Blood request not found");
  }

  const isAdmin =
    caller.role === Role.ADMIN || caller.role === Role.SUPER_ADMIN;
  if (!isAdmin && String(existing.seekerId) !== String(caller.userId)) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You can only update your own blood requests"
    );
  }

  const updateData: Record<string, any> = { ...payload };
  if (file) {
    const uploaded = await uploadBufferToCloudinary(
      file.buffer,
      file.originalname,
      "bloodmate/requests"
    );
    await deleteFromCloudinary(existing.attachmentPublicId);
    updateData.attachmentUrl = uploaded.url;
    updateData.attachmentPublicId = uploaded.publicId;
  }

  const updated = await BloodRequest.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  }).lean();

  return updated;
};

const reviewBloodRequest = async (
  id: string,
  reviewStatus: ReviewStatus,
  flagReason?: string
) => {
  const updated = await BloodRequest.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { reviewStatus, flagReason: flagReason || "" },
    { new: true, runValidators: true }
  ).lean();

  if (!updated) {
    throw new AppError(httpStatus.NOT_FOUND, "Blood request not found");
  }
  return updated;
};

const deleteBloodRequest = async (
  id: string,
  caller: { userId: Types.ObjectId | string; role: string }
) => {
  const existing = await BloodRequest.findOne({ _id: id, isDeleted: false }).select(
    "+attachmentPublicId"
  );
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, "Blood request not found");
  }

  const isAdmin =
    caller.role === Role.ADMIN || caller.role === Role.SUPER_ADMIN;
  if (!isAdmin && String(existing.seekerId) !== String(caller.userId)) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You can only delete your own blood requests"
    );
  }

  await deleteFromCloudinary(existing.attachmentPublicId);

  const deleted = await BloodRequest.findByIdAndUpdate(
    id,
    {
      isDeleted: true,
      status: RequestStatus.CANCELLED,
      deletedAt: new Date(),
    },
    { new: true }
  ).lean();

  return deleted;
};

export const BloodRequestServices = {
  createBloodRequest,
  getAllBloodRequests,
  getMyBloodRequests,
  getSingleBloodRequest,
  updateBloodRequest,
  reviewBloodRequest,
  deleteBloodRequest,
};
