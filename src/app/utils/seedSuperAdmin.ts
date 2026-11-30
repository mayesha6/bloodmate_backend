import bcrypt from "bcryptjs";
import { envVars } from "../config/env";
import { IsActive, Role } from "../modules/user/user.interface";
import { User } from "../modules/user/user.model";

export const seedSuperAdmin = async () => {
  const existing = await User.findOne({ email: envVars.SUPER_ADMIN_EMAIL });
  if (existing) {
    return existing;
  }

  const hashedPassword = await bcrypt.hash(
    envVars.SUPER_ADMIN_PASSWORD,
    Number(envVars.BCRYPT_SALT_ROUND)
  );

  const superAdmin = await User.create({
    name: "BloodMate Super Admin",
    email: envVars.SUPER_ADMIN_EMAIL,
    password: hashedPassword,
    role: Role.SUPER_ADMIN,
    isActive: IsActive.ACTIVE,
    isVerified: true,
    isDonor: false,
    isAvailable: false,
    areaName: "Dhaka HQ",
  });

  return superAdmin;
};
