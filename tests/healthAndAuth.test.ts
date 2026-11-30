import request from "supertest";
import app from "../src/app";
import { IsActive, Role } from "../src/app/modules/user/user.interface";
import { User } from "../src/app/modules/user/user.model";
import { generateToken } from "../src/app/utils/jwt";
import { envVars } from "../src/app/config/env";

describe("Health Check, Validation & RBAC Middleware", () => {
  it("GET /api/v1/health should return service status", async () => {
    const res = await request(app).get("/api/v1/health");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.service).toBe("BloodMate API");
    expect(res.body.redis).toBe("fallback");
  });

  it("GET /api/v1/auth/google should redirect to Google OAuth consent screen", async () => {
    const res = await request(app).get("/api/v1/auth/google?redirect=/dashboard");
    expect(res.status).toBe(302);
    expect(res.headers.location).toContain("accounts.google.com");
  });

  it("POST /api/v1/auth/logout should clear cookies", async () => {
    const res = await request(app).post("/api/v1/auth/logout");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("POST /api/v1/auth/login should fail Zod validation on empty body", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({});
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Zod Validation Error");
  });

  it("GET /api/v1/admin/stats should return 401 when no token is provided", async () => {
    const res = await request(app).get("/api/v1/admin/stats");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("GET /api/v1/admin/stats should return 403 for USER role (RBAC enforcement)", async () => {
    const token = generateToken(
      { userId: "65f000000000000000000001", email: "user@test.com", role: Role.USER },
      envVars.JWT_ACCESS_SECRET,
      "1h"
    );

    jest.spyOn(User, "findById").mockResolvedValue({
      _id: "65f000000000000000000001",
      email: "user@test.com",
      role: Role.USER,
      isVerified: true,
      isDeleted: false,
      isActive: IsActive.ACTIVE,
    } as any);

    const res = await request(app)
      .get("/api/v1/admin/stats")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body.message).toContain("not permitted");
  });
});
