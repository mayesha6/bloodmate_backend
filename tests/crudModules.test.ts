import request from "supertest";
import app from "../src/app";
import { envVars } from "../src/app/config/env";
import { AiServices } from "../src/app/modules/ai/ai.services";
import { BloodRequestServices } from "../src/app/modules/bloodRequest/bloodRequest.services";
import { DashboardServices } from "../src/app/modules/dashboard/dashboard.services";
import { IsActive, Role } from "../src/app/modules/user/user.interface";
import { User } from "../src/app/modules/user/user.model";
import { UserServices } from "../src/app/modules/user/user.services";
import { generateToken } from "../src/app/utils/jwt";

const makeToken = (role: Role, userId = "65f000000000000000000002") =>
  generateToken({ userId, email: "actor@test.com", role }, envVars.JWT_ACCESS_SECRET, "1h");

describe("Module CRUD & RBAC Endpoints", () => {
  it("GET /api/v1/user/donors/nearby should return masked donors publicly", async () => {
    jest.spyOn(UserServices, "getNearbyDonors").mockResolvedValue([
      {
        _id: "65f000000000000000000010",
        name: "Rafi Hasan",
        bloodGroup: "O+",
        areaName: "Dhanmondi",
        distanceKm: 1.2,
        isEligible: true,
        phoneHidden: true,
      } as any,
    ]);

    const res = await request(app).get("/api/v1/user/donors/nearby?bloodGroup=O+");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data[0].phoneHidden).toBe(true);
  });

  it("GET /api/v1/admin/stats should allow ADMIN role", async () => {
    const token = makeToken(Role.ADMIN);
    jest.spyOn(User, "findById").mockResolvedValue({
      _id: "65f000000000000000000002",
      email: "admin@test.com",
      role: Role.ADMIN,
      isVerified: true,
      isDeleted: false,
      isActive: IsActive.ACTIVE,
    } as any);

    jest.spyOn(DashboardServices, "getDashboardStats").mockResolvedValue({
      totalUsers: 22,
      totalDonors: 18,
      availableDonors: 16,
      activeRequests: 4,
      fulfilledToday: 1,
      needsReviewCount: 1,
    });

    const res = await request(app)
      .get("/api/v1/admin/stats")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totalDonors).toBe(18);
  });

  it("POST /api/v1/ai/parse-request should extract structured fields for USER", async () => {
    const token = makeToken(Role.USER);
    jest.spyOn(User, "findById").mockResolvedValue({
      _id: "65f000000000000000000002",
      email: "user@test.com",
      role: Role.USER,
      isVerified: true,
      isDeleted: false,
      isActive: IsActive.ACTIVE,
    } as any);

    jest.spyOn(AiServices, "parseBloodRequestText").mockResolvedValue({
      logId: "65f000000000000000000099" as any,
      modelName: "deterministic-fallback",
      extracted: {
        bloodGroup: "O+",
        bagsNeeded: 2,
        urgency: "URGENT" as any,
        hospitalName: "Square Hospital",
        areaName: "Panthapath",
        contactPhone: "01711000114",
        note: "Need 2 bags O+ at Square Hospital",
      },
    });

    const res = await request(app)
      .post("/api/v1/ai/parse-request")
      .set("Authorization", `Bearer ${token}`)
      .send({ rawText: "Need 2 bags O+ at Square Hospital" });

    expect(res.status).toBe(200);
    expect(res.body.data.extracted.bloodGroup).toBe("O+");
  });

  it("PATCH /api/v1/blood-request/:id/review should block USER and allow ADMIN", async () => {
    const userToken = makeToken(Role.USER);
    jest.spyOn(User, "findById").mockResolvedValue({
      _id: "65f000000000000000000002",
      email: "user@test.com",
      role: Role.USER,
      isVerified: true,
      isDeleted: false,
      isActive: IsActive.ACTIVE,
    } as any);

    const blockedRes = await request(app)
      .patch("/api/v1/blood-request/65f000000000000000000050/review")
      .set("Authorization", `Bearer ${userToken}`)
      .send({ reviewStatus: "APPROVED" });

    expect(blockedRes.status).toBe(403);

    const adminToken = makeToken(Role.ADMIN, "65f000000000000000000003");
    jest.spyOn(User, "findById").mockResolvedValue({
      _id: "65f000000000000000000003",
      email: "admin@test.com",
      role: Role.ADMIN,
      isVerified: true,
      isDeleted: false,
      isActive: IsActive.ACTIVE,
    } as any);
    jest.spyOn(BloodRequestServices, "reviewBloodRequest").mockResolvedValue({
      _id: "65f000000000000000000050",
      reviewStatus: "APPROVED",
    } as any);

    const okRes = await request(app)
      .patch("/api/v1/blood-request/65f000000000000000000050/review")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ reviewStatus: "APPROVED" });

    expect(okRes.status).toBe(200);
    expect(okRes.body.data.reviewStatus).toBe("APPROVED");
  });
});
