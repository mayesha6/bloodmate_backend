import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { envVars } from "../config/env";
import {
  RequestStatus,
  RequestUrgency,
  ReviewStatus,
} from "../modules/bloodRequest/bloodRequest.interface";
import { BloodRequest } from "../modules/bloodRequest/bloodRequest.model";
import {
  DeliveryChannel,
  DeliveryStatus,
  DonorResponse,
  NotificationType,
} from "../modules/notification/notification.interface";
import { NotificationLog } from "../modules/notification/notification.model";
import { IsActive, Role } from "../modules/user/user.interface";
import { User } from "../modules/user/user.model";
import { TBloodGroup } from "../utils/constant";
import { seedSuperAdmin } from "../utils/seedSuperAdmin";

const DEMO_USERS: Array<{
  name: string;
  email: string;
  phone: string;
  bloodGroup: TBloodGroup;
  areaName: string;
  coords: [number, number];
  isDonor: boolean;
  isAvailable: boolean;
  daysAgoDonated: number | null;
}> = [
  { name: "Rafi Hasan", email: "rafi.hasan@demo.bloodmate", phone: "01711000101", bloodGroup: "O+", areaName: "Dhanmondi", coords: [90.3742, 23.7461], isDonor: true, isAvailable: true, daysAgoDonated: 140 },
  { name: "Nusrat Jahan", email: "nusrat.jahan@demo.bloodmate", phone: "01711000102", bloodGroup: "A+", areaName: "Panthapath", coords: [90.3845, 23.7525], isDonor: true, isAvailable: true, daysAgoDonated: 180 },
  { name: "Tanvir Ahmed", email: "tanvir.ahmed@demo.bloodmate", phone: "01711000103", bloodGroup: "B+", areaName: "Kalabagan", coords: [90.3812, 23.7498], isDonor: true, isAvailable: true, daysAgoDonated: 103 },
  { name: "Mehedi Hasan", email: "mehedi.hasan@demo.bloodmate", phone: "01711000104", bloodGroup: "B+", areaName: "Green Road", coords: [90.3868, 23.7475], isDonor: true, isAvailable: true, daysAgoDonated: 210 },
  { name: "Sadia Islam", email: "sadia.islam@demo.bloodmate", phone: "01711000105", bloodGroup: "O-", areaName: "Shahbagh", coords: [90.3956, 23.7389], isDonor: true, isAvailable: true, daysAgoDonated: 150 },
  { name: "Arif Chowdhury", email: "arif.chowdhury@demo.bloodmate", phone: "01711000106", bloodGroup: "AB+", areaName: "Mohammadpur", coords: [90.3587, 23.7654], isDonor: true, isAvailable: true, daysAgoDonated: 120 },
  { name: "Farzana Akter", email: "farzana.akter@demo.bloodmate", phone: "01711000107", bloodGroup: "O+", areaName: "Farmgate", coords: [90.3872, 23.7561], isDonor: true, isAvailable: true, daysAgoDonated: 95 },
  { name: "Imran Khan", email: "imran.khan@demo.bloodmate", phone: "01711000108", bloodGroup: "A-", areaName: "Banani", coords: [90.4043, 23.7937], isDonor: true, isAvailable: true, daysAgoDonated: 240 },
  { name: "Rumana Haque", email: "rumana.haque@demo.bloodmate", phone: "01711000109", bloodGroup: "B-", areaName: "Gulshan 1", coords: [90.4172, 23.7805], isDonor: true, isAvailable: true, daysAgoDonated: 190 },
  { name: "Shakil Rahman", email: "shakil.rahman@demo.bloodmate", phone: "01711000110", bloodGroup: "O+", areaName: "Mirpur 10", coords: [90.3686, 23.8069], isDonor: true, isAvailable: true, daysAgoDonated: 30 }, // In cooldown
  { name: "Labiba Noor", email: "labiba.noor@demo.bloodmate", phone: "01711000111", bloodGroup: "A+", areaName: "Uttara Sector 7", coords: [90.3984, 23.8685], isDonor: true, isAvailable: true, daysAgoDonated: null },
  { name: "Tahsin Kabir", email: "tahsin.kabir@demo.bloodmate", phone: "01711000112", bloodGroup: "O+", areaName: "Lalmatia", coords: [90.3702, 23.7558], isDonor: true, isAvailable: true, daysAgoDonated: 165 },
  { name: "Mitu Sultana", email: "mitu.sultana@demo.bloodmate", phone: "01711000113", bloodGroup: "AB-", areaName: "Badda", coords: [90.4264, 23.7806], isDonor: true, isAvailable: false, daysAgoDonated: 110 },
  { name: "Mahmud Rahman", email: "mahmud.rahman@demo.bloodmate", phone: "01711000114", bloodGroup: "A+", areaName: "Motijheel", coords: [90.4175, 23.733], isDonor: false, isAvailable: false, daysAgoDonated: null },
  { name: "Sharmin Akter", email: "sharmin.akter@demo.bloodmate", phone: "01711000115", bloodGroup: "O+", areaName: "Rampura", coords: [90.4203, 23.7615], isDonor: true, isAvailable: true, daysAgoDonated: 130 },
  { name: "Jahid Hasan", email: "jahid.hasan@demo.bloodmate", phone: "01711000116", bloodGroup: "B+", areaName: "Khilgaon", coords: [90.4268, 23.7501], isDonor: false, isAvailable: false, daysAgoDonated: null },
  { name: "Nadia Karim", email: "nadia.karim@demo.bloodmate", phone: "01711000117", bloodGroup: "O+", areaName: "Bashundhara R/A", coords: [90.4316, 23.8191], isDonor: true, isAvailable: true, daysAgoDonated: 200 },
  { name: "Sohel Rana", email: "sohel.rana@demo.bloodmate", phone: "01711000118", bloodGroup: "A+", areaName: "Moghbazar", coords: [90.4024, 23.7494], isDonor: true, isAvailable: true, daysAgoDonated: 115 },
  { name: "Tania Sultana", email: "tania.sultana@demo.bloodmate", phone: "01711000119", bloodGroup: "B+", areaName: "Jatrabari", coords: [90.4342, 23.7104], isDonor: true, isAvailable: true, daysAgoDonated: null },
  { name: "Faisal Mahmud", email: "faisal.mahmud@demo.bloodmate", phone: "01711000120", bloodGroup: "O-", areaName: "Mirpur 1", coords: [90.3537, 23.7956], isDonor: true, isAvailable: true, daysAgoDonated: 270 },
];

const runSeed = async () => {
  await mongoose.connect(envVars.DB_URL);
  console.log("Connected to MongoDB for seeding...");

  await seedSuperAdmin();

  const passwordHash = await bcrypt.hash("Demo1234!", Number(envVars.BCRYPT_SALT_ROUND));

  await User.findOneAndUpdate(
    { email: "moderator@bloodmate.local" },
    {
      name: "BloodMate Admin",
      email: "moderator@bloodmate.local",
      password: passwordHash,
      role: Role.ADMIN,
      isActive: IsActive.ACTIVE,
      isVerified: true,
      isDonor: false,
      isAvailable: false,
      areaName: "Dhaka Central",
    },
    { upsert: true, new: true }
  );

  const createdUsers: any[] = [];
  for (const item of DEMO_USERS) {
    const lastDonatedAt = item.daysAgoDonated
      ? new Date(Date.now() - item.daysAgoDonated * 24 * 60 * 60 * 1000)
      : null;

    const user = await User.findOneAndUpdate(
      { email: item.email },
      {
        name: item.name,
        email: item.email,
        password: passwordHash,
        phone: item.phone,
        role: Role.USER,
        isActive: IsActive.ACTIVE,
        isVerified: true,
        isDeleted: false,
        isDonor: item.isDonor,
        isAvailable: item.isAvailable,
        bloodGroup: item.bloodGroup,
        areaName: item.areaName,
        location: { type: "Point", coordinates: item.coords },
        preferredRadiusKm: 10,
        showNeighborhoodOnly: true,
        emailAlertsEnabled: true,
        lastDonatedAt,
      },
      { upsert: true, new: true }
    );
    createdUsers.push(user);
  }

  const existingRequests = await BloodRequest.countDocuments();
  if (existingRequests === 0) {
    const requests = await BloodRequest.insertMany([
      {
        seekerId: createdUsers[13]._id,
        bloodGroup: "O+",
        bagsNeeded: 2,
        urgency: RequestUrgency.CRITICAL,
        hospitalName: "Square Hospital",
        areaName: "Panthapath",
        location: { type: "Point", coordinates: [90.3848, 23.753] },
        contactPhone: "01711000114",
        note: "Dengue patient, ward 5",
        aiAssisted: true,
        status: RequestStatus.OPEN,
        reviewStatus: ReviewStatus.APPROVED,
      },
      {
        seekerId: createdUsers[15]._id,
        bloodGroup: "B+",
        bagsNeeded: 1,
        urgency: RequestUrgency.URGENT,
        hospitalName: "Labaid Specialized Hospital",
        areaName: "Dhanmondi",
        location: { type: "Point", coordinates: [90.3819, 23.7426] },
        contactPhone: "01711000116",
        note: "For my uncle's surgery",
        aiAssisted: false,
        status: RequestStatus.MATCHED,
        reviewStatus: ReviewStatus.APPROVED,
      },
      {
        seekerId: createdUsers[13]._id,
        bloodGroup: "A+",
        bagsNeeded: 2,
        urgency: RequestUrgency.URGENT,
        hospitalName: "Dhaka Medical College Hospital",
        areaName: "Shahbagh",
        location: { type: "Point", coordinates: [90.3976, 23.7259] },
        contactPhone: "01711000114",
        note: "Emergency orthopedic unit",
        aiAssisted: false,
        status: RequestStatus.FULFILLED,
        reviewStatus: ReviewStatus.APPROVED,
      },
      {
        seekerId: createdUsers[15]._id,
        bloodGroup: "AB+",
        bagsNeeded: 1,
        urgency: RequestUrgency.NORMAL,
        hospitalName: "United Hospital",
        areaName: "Gulshan 2",
        location: { type: "Point", coordinates: [90.4158, 23.8047] },
        contactPhone: "01711000116",
        note: "Scheduled cardiac procedure",
        aiAssisted: false,
        status: RequestStatus.OPEN,
        reviewStatus: ReviewStatus.APPROVED,
      },
      {
        seekerId: createdUsers[13]._id,
        bloodGroup: "O-",
        bagsNeeded: 1,
        urgency: RequestUrgency.CRITICAL,
        hospitalName: "BIRDEM General Hospital",
        areaName: "Shahbagh",
        location: { type: "Point", coordinates: [90.3963, 23.7393] },
        contactPhone: "01711000114",
        note: "ICU urgent requirement",
        aiAssisted: true,
        status: RequestStatus.OPEN,
        reviewStatus: ReviewStatus.APPROVED,
      },
      {
        seekerId: createdUsers[15]._id,
        bloodGroup: "O+",
        bagsNeeded: 3,
        urgency: RequestUrgency.URGENT,
        hospitalName: "Mirpur 1 (clinic not named)",
        areaName: "Mirpur 1",
        location: { type: "Point", coordinates: [90.3537, 23.7956] },
        contactPhone: "01711000116",
        note: "Asks donors for an advance payment by mobile banking",
        aiAssisted: false,
        status: RequestStatus.OPEN,
        reviewStatus: ReviewStatus.NEEDS_REVIEW,
        flagReason: 'Flagged for manual review (matched: "advance payment")',
      },
    ]);

    await NotificationLog.create({
      requestId: requests[1]._id,
      seekerId: createdUsers[15]._id,
      donorId: createdUsers[2]._id,
      type: NotificationType.DIRECT_CONTACT,
      channel: DeliveryChannel.PREVIEW,
      deliveryStatus: DeliveryStatus.SENT,
      donorResponse: DonorResponse.ACCEPTED,
      phoneUnlocked: true,
      isRead: true,
    });
  }

  console.log("Seed completed: 20 demo users/donors + 6 blood requests ready.");
  await mongoose.disconnect();
};

runSeed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
