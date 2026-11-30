import bcrypt from "bcryptjs";
import request from "supertest";
import app from "../src/app";
import { redisGet, redisSetEx } from "../src/app/config/redis.config";
import { IsActive, Role } from "../src/app/modules/user/user.interface";
import { User } from "../src/app/modules/user/user.model";

describe("Messanmarcus-Style Auth & Redis OTP Flows", () => {
  it("should verify signup OTP from Redis store and mark user verified", async () => {
    const email = "otpuser@bloodmate.test";
    const saveMock = jest.fn().mockResolvedValue(true);
    const mockUser: any = {
      _id: "65f000000000000000000101",
      email,
      name: "OTP User",
      isDeleted: false,
      isVerified: false,
      save: saveMock,
    };

    jest.spyOn(User, "findOne").mockResolvedValue(mockUser);
    await redisSetEx(`otp:${email}`, "123456", 120);

    const badRes = await request(app)
      .post("/api/v1/otp/verify-signup-otp")
      .send({ email, otp: "999999" });
    expect(badRes.status).toBe(400);

    const okRes = await request(app)
      .post("/api/v1/otp/verify-signup-otp")
      .send({ email, otp: "123456" });
    expect(okRes.status).toBe(200);
    expect(okRes.body.success).toBe(true);
    expect(mockUser.isVerified).toBe(true);
    expect(saveMock).toHaveBeenCalledTimes(1);
    expect(await redisGet(`otp:${email}`)).toBeNull();
  });

  it("should support forgot-password -> verify-reset-password -> single-use reset-password", async () => {
    const email = "resetuser@bloodmate.test";
    const saveMock = jest.fn().mockResolvedValue(true);
    const mockUser: any = {
      _id: "65f000000000000000000102",
      email,
      name: "Reset User",
      role: Role.USER,
      isDeleted: false,
      isVerified: true,
      isActive: IsActive.ACTIVE,
      password: "old_hashed_password",
      save: saveMock,
    };

    jest.spyOn(User, "findOne").mockImplementation(() => {
      const q: any = Promise.resolve(mockUser);
      q.select = jest.fn().mockResolvedValue(mockUser);
      return q;
    });

    const forgotRes = await request(app)
      .post("/api/v1/auth/forgot-password")
      .send({ email });
    expect(forgotRes.status).toBe(200);
    const otp = forgotRes.body.data?.devOtp;
    expect(otp).toHaveLength(6);

    // Anti-spam check on immediate resend
    const spamRes = await request(app)
      .post("/api/v1/otp/forget-resend-otp")
      .send({ email });
    expect(spamRes.status).toBe(429);

    // Verify reset OTP -> receive single-use resetToken
    const verifyRes = await request(app)
      .post("/api/v1/otp/verify-reset-password")
      .send({ email, otp });
    expect(verifyRes.status).toBe(200);
    const resetToken = verifyRes.body.data.resetToken;
    expect(typeof resetToken).toBe("string");

    // Reset password using resetToken
    const resetRes = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({
        email,
        resetToken,
        newPassword: "NewStrong@123",
        confirmPassword: "NewStrong@123",
      });
    expect(resetRes.status).toBe(200);
    expect(saveMock).toHaveBeenCalledTimes(1);

    // Reusing same single-use resetToken must fail with 401
    const reuseRes = await request(app)
      .post("/api/v1/auth/reset-password")
      .send({
        email,
        resetToken,
        newPassword: "NewStrong@123",
        confirmPassword: "NewStrong@123",
      });
    expect(reuseRes.status).toBe(401);
  });

  it("should authenticate via Passport LocalStrategy and return cookies + tokens", async () => {
    const email = "localuser@bloodmate.test";
    const hashed = await bcrypt.hash("Strong@123", 4);
    const mockUser: any = {
      _id: "65f000000000000000000103",
      email,
      name: "Local User",
      role: Role.USER,
      isDeleted: false,
      isVerified: true,
      isActive: IsActive.ACTIVE,
      password: hashed,
      auths: [{ provider: "credentials", providerId: email }],
      toObject: () => ({
        _id: "65f000000000000000000103",
        email,
        name: "Local User",
        role: Role.USER,
        password: hashed,
      }),
    };

    jest.spyOn(User, "findOne").mockImplementation(() => {
      const q: any = {};
      q.select = jest.fn().mockResolvedValue(mockUser);
      return q;
    });

    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email, password: "Strong@123" });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.success).toBe(true);
    expect(loginRes.body.data.accessToken).toBeDefined();
    expect(loginRes.body.data.user.password).toBeUndefined();
  });
});
