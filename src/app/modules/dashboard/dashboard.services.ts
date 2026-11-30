import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import AppError from "../../errorHelpers/AppError";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { RequestStatus, ReviewStatus } from "../bloodRequest/bloodRequest.interface";
import { BloodRequest } from "../bloodRequest/bloodRequest.model";
import { IsActive } from "../user/user.interface";
import { User } from "../user/user.model";
import { moderationNoteSearchableFields } from "./dashboard.constant";
import { IModerationNote } from "./dashboard.interface";
import { ModerationNote } from "./dashboard.model";

const getDashboardStats = async () => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const [
    totalUsers,
    totalDonors,
    availableDonors,
    activeRequests,
    fulfilledToday,
    needsReviewCount,
  ] = await Promise.all([
    User.countDocuments({ isDeleted: false }),
    User.countDocuments({ isDeleted: false, isDonor: true }),
    User.countDocuments({
      isDeleted: false,
      isActive: IsActive.ACTIVE,
      isDonor: true,
      isAvailable: true,
    }),
    BloodRequest.countDocuments({
      isDeleted: false,
      status: { $in: [RequestStatus.OPEN, RequestStatus.MATCHED] },
    }),
    BloodRequest.countDocuments({
      isDeleted: false,
      status: RequestStatus.FULFILLED,
      updatedAt: { $gte: startOfToday },
    }),
    BloodRequest.countDocuments({
      isDeleted: false,
      reviewStatus: ReviewStatus.NEEDS_REVIEW,
    }),
  ]);

  return {
    totalUsers,
    totalDonors,
    availableDonors,
    activeRequests,
    fulfilledToday,
    needsReviewCount,
  };
};

const getFlaggedRequests = async () => {
  return BloodRequest.find({
    isDeleted: false,
    reviewStatus: ReviewStatus.NEEDS_REVIEW,
  })
    .populate("seekerId", "name email areaName")
    .sort({ createdAt: -1 })
    .lean();
};

const createModerationNote = async (
  adminId: string,
  payload: {
    targetType: "USER" | "BLOOD_REQUEST";
    targetId: string;
    note: string;
    actionTaken: string;
  }
) => {
  return ModerationNote.create({
    adminId: new Types.ObjectId(adminId),
    targetType: payload.targetType,
    targetId: new Types.ObjectId(payload.targetId),
    note: payload.note,
    actionTaken: payload.actionTaken,
  });
};

const getAllModerationNotes = async (query: Record<string, any>) => {
  const baseQuery = ModerationNote.find().populate("adminId", "name email");
  const queryBuilder = new QueryBuilder<IModerationNote>(baseQuery, query)
    .filter()
    .search(moderationNoteSearchableFields)
    .sort()
    .paginate();

  const data = await queryBuilder.build();
  const meta = await queryBuilder.getMeta();
  return { data, meta };
};

const getSingleModerationNote = async (id: string) => {
  const note = await ModerationNote.findById(id)
    .populate("adminId", "name email")
    .lean();
  if (!note) throw new AppError(httpStatus.NOT_FOUND, "Moderation note not found");
  return note;
};

const updateModerationNote = async (
  id: string,
  payload: Partial<IModerationNote>
) => {
  const updated = await ModerationNote.findByIdAndUpdate(id, payload, {
    new: true,
    runValidators: true,
  }).lean();
  if (!updated) throw new AppError(httpStatus.NOT_FOUND, "Moderation note not found");
  return updated;
};

const deleteModerationNote = async (id: string) => {
  const deleted = await ModerationNote.findByIdAndDelete(id).lean();
  if (!deleted) throw new AppError(httpStatus.NOT_FOUND, "Moderation note not found");
  return deleted;
};

export const DashboardServices = {
  getDashboardStats,
  getFlaggedRequests,
  createModerationNote,
  getAllModerationNotes,
  getSingleModerationNote,
  updateModerationNote,
  deleteModerationNote,
};
