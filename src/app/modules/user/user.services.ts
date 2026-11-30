import bcrypt from "bcryptjs";
import httpStatus from "http-status-codes";
import {
  deleteFromCloudinary,
  uploadBufferToCloudinary,
} from "../../config/cloudinary.config";
import { envVars } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import {
  applyLocationPrivacy,
  calculateDistanceKm,
  getDonationEligibility,
} from "../../utils/geoAndEligibility";
import { QueryBuilder } from "../../utils/QueryBuilder";
import { OtpService } from "../otp/otp.service";
import { PUBLIC_USER_PROJECTION, userSearchableFields } from "./user.constant";
import { IsActive, IUser, Role } from "./user.interface";
import { User } from "./user.model";

const buildGeoPoint = (lat?: number, lng?: number) => {
  if (typeof lat === "number" && typeof lng === "number") {
    return { type: "Point" as const, coordinates: [lng, lat] as [number, number] };
  }
  return undefined;
};

const createUser = async (
  payload: Record<string, any>,
  file?: Express.Multer.File
) => {
  const existing = await User.findOne({ email: payload.email.toLowerCase() });
  if (existing && !existing.isDeleted) {
    throw new AppError(httpStatus.CONFLICT, "An account with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(
    payload.password,
    Number(envVars.BCRYPT_SALT_ROUND)
  );

  let picture: string | undefined;
  let picturePublicId: string | undefined;

  if (file) {
    const uploaded = await uploadBufferToCloudinary(
      file.buffer,
      file.originalname,
      "bloodmate/avatars"
    );
    picture = uploaded.url;
    picturePublicId = uploaded.publicId;
  }

  const location = buildGeoPoint(payload.lat, payload.lng);

  const created = await User.create({
    name: payload.name,
    email: payload.email.toLowerCase(),
    password: hashedPassword,
    phone: payload.phone,
    picture,
    picturePublicId,
    role: Role.USER,
    isActive: IsActive.ACTIVE,
    isVerified: false,
    auths: [{ provider: "credentials", providerId: payload.email.toLowerCase() }],
    isDonor: Boolean(payload.isDonor),
    isAvailable: payload.isAvailable ?? Boolean(payload.isDonor),
    bloodGroup: payload.bloodGroup,
    areaName: payload.areaName,
    location,
    preferredRadiusKm: payload.preferredRadiusKm ?? 10,
    showNeighborhoodOnly: payload.showNeighborhoodOnly ?? true,
    lastDonatedAt: payload.lastDonatedAt ? new Date(payload.lastDonatedAt) : null,
  });

  const otpResult = await OtpService.sendSignupOtp(created.email, created.name);

  const safeUser = await User.findById(created._id).select(PUBLIC_USER_PROJECTION).lean();

  return {
    user: safeUser,
    otpChannel: otpResult.channel,
    otpPreviewCode: envVars.NODE_ENV === "development" ? otpResult.devOtp : undefined,
  };
};

const getAllUsers = async (query: Record<string, any>) => {
  const baseQuery = User.find({ isDeleted: false }).select(PUBLIC_USER_PROJECTION);
  const queryBuilder = new QueryBuilder<IUser>(baseQuery, query)
    .filter()
    .search(userSearchableFields)
    .sort()
    .fields()
    .paginate();

  const data = await queryBuilder.build();
  const meta = await queryBuilder.getMeta();
  return { data, meta };
};

const getNearbyDonors = async (query: Record<string, any>) => {
  const filter: Record<string, any> = {
    isDeleted: false,
    isActive: IsActive.ACTIVE,
    isVerified: true,
    isDonor: true,
    isAvailable: true,
  };

  if (query.bloodGroup && query.bloodGroup !== "ALL") {
    filter.bloodGroup = query.bloodGroup;
  }
  if (query.areaName) {
    filter.areaName = { $regex: String(query.areaName), $options: "i" };
  }

  const donors = await User.find(filter)
    .select("name bloodGroup areaName location showNeighborhoodOnly lastDonatedAt picture preferredRadiusKm")
    .lean();

  const searchLat = query.lat !== undefined ? Number(query.lat) : undefined;
  const searchLng = query.lng !== undefined ? Number(query.lng) : undefined;
  const radiusKm = query.radiusKm !== undefined ? Number(query.radiusKm) : 10;

  const formatted = donors
    .map((donor) => {
      const eligibility = getDonationEligibility(donor.lastDonatedAt);
      const coords = donor.location?.coordinates;
      const distanceKm =
        searchLat !== undefined &&
        searchLng !== undefined &&
        coords &&
        coords.length === 2
          ? calculateDistanceKm(searchLat, searchLng, coords[1], coords[0])
          : null;

      return {
        _id: donor._id,
        name: donor.name,
        bloodGroup: donor.bloodGroup,
        areaName: donor.areaName || "Dhaka",
        picture: donor.picture,
        coordinates: applyLocationPrivacy(
          coords,
          donor.showNeighborhoodOnly ?? true
        ),
        distanceKm,
        isEligible: eligibility.isEligible,
        daysSinceLastDonation: eligibility.daysSinceLastDonation,
        phoneHidden: true,
      };
    })
    .filter((d) => {
      if (query.onlyEligible === "true" && !d.isEligible) return false;
      if (d.distanceKm !== null && d.distanceKm > radiusKm) return false;
      return true;
    })
    .sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      return 0;
    });

  return formatted;
};

const getSingleUser = async (id: string) => {
  const user = await User.findOne({ _id: id, isDeleted: false })
    .select(PUBLIC_USER_PROJECTION)
    .lean();

  if (!user) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }
  return user;
};

const updateUser = async (
  id: string,
  payload: Record<string, any>,
  file?: Express.Multer.File
) => {
  const existing = await User.findOne({ _id: id, isDeleted: false }).select(
    "+picturePublicId"
  );
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  const updateData: Record<string, any> = { ...payload };
  delete updateData.lat;
  delete updateData.lng;
  delete updateData.password;

  const location = buildGeoPoint(payload.lat, payload.lng);
  if (location) {
    updateData.location = location;
  }

  if (payload.lastDonatedAt !== undefined) {
    updateData.lastDonatedAt = payload.lastDonatedAt
      ? new Date(payload.lastDonatedAt)
      : null;
  }

  if (file) {
    const uploaded = await uploadBufferToCloudinary(
      file.buffer,
      file.originalname,
      "bloodmate/avatars"
    );
    await deleteFromCloudinary(existing.picturePublicId);
    updateData.picture = uploaded.url;
    updateData.picturePublicId = uploaded.publicId;
  }

  const updated = await User.findByIdAndUpdate(id, updateData, {
    new: true,
    runValidators: true,
  })
    .select(PUBLIC_USER_PROJECTION)
    .lean();

  return updated;
};

const softDeleteUser = async (id: string) => {
  const existing = await User.findOne({ _id: id, isDeleted: false }).select(
    "+picturePublicId"
  );
  if (!existing) {
    throw new AppError(httpStatus.NOT_FOUND, "User not found");
  }

  await deleteFromCloudinary(existing.picturePublicId);

  const deleted = await User.findByIdAndUpdate(
    id,
    {
      isDeleted: true,
      isAvailable: false,
      isActive: IsActive.INACTIVE,
      deletedAt: new Date(),
    },
    { new: true }
  )
    .select(PUBLIC_USER_PROJECTION)
    .lean();

  return deleted;
};

export const UserServices = {
  createUser,
  getAllUsers,
  getNearbyDonors,
  getSingleUser,
  updateUser,
  softDeleteUser,
};
