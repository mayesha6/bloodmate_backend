import dotenv from "dotenv";

dotenv.config();

interface EnvConfig {
  PORT: string;
  DB_URL: string;
  NODE_ENV: "development" | "production" | "test";
  BCRYPT_SALT_ROUND: string;
  JWT_ACCESS_SECRET: string;
  JWT_ACCESS_EXPIRES: string;
  JWT_REFRESH_SECRET: string;
  JWT_REFRESH_EXPIRES: string;
  JWT_PASSWORD_RESET_SECRET: string;
  EXPRESS_SESSION_SECRET: string;
  SUPER_ADMIN_EMAIL: string;
  SUPER_ADMIN_PASSWORD: string;
  FRONTEND_URL: string;
  FRONTEND_LOCALHOST_URL: string;
  CLOUDINARY: {
    CLOUDINARY_CLOUD_NAME: string;
    CLOUDINARY_API_KEY: string;
    CLOUDINARY_API_SECRET: string;
  };
  EMAIL_SENDER: {
    SMTP_HOST: string;
    SMTP_PORT: string;
    SMTP_USER: string;
    SMTP_PASS: string;
    SMTP_FROM: string;
  };
  GEMINI: {
    API_KEY: string;
    MODEL: string;
  };
  REDIS: {
    HOST: string;
    PORT: number;
    USERNAME: string;
    PASSWORD: string;
  };
  GOOGLE: {
    CLIENT_ID: string;
    CLIENT_SECRET: string;
    CALLBACK_URL: string;
  };
  OTP_EXPIRES_MINUTES: number;
  DONATION_COOLDOWN_DAYS: number;
}

const loadEnvVariables = (): EnvConfig => {
  const requiredEnvVariables: string[] = [
    "PORT",
    "DB_URL",
    "NODE_ENV",
    "JWT_ACCESS_SECRET",
    "JWT_REFRESH_SECRET",
  ];

  requiredEnvVariables.forEach((key) => {
    if (!process.env[key]) {
      throw new Error(`Missing required environment variable ${key}`);
    }
  });

  return {
    PORT: process.env.PORT as string,
    DB_URL: process.env.DB_URL as string,
    NODE_ENV: (process.env.NODE_ENV as EnvConfig["NODE_ENV"]) || "development",
    BCRYPT_SALT_ROUND: process.env.BCRYPT_SALT_ROUND || "10",
    JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET as string,
    JWT_ACCESS_EXPIRES: process.env.JWT_ACCESS_EXPIRES || "1d",
    JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET as string,
    JWT_REFRESH_EXPIRES: process.env.JWT_REFRESH_EXPIRES || "7d",
    JWT_PASSWORD_RESET_SECRET:
      process.env.JWT_PASSWORD_RESET_SECRET ||
      (process.env.JWT_ACCESS_SECRET as string),
    EXPRESS_SESSION_SECRET:
      process.env.EXPRESS_SESSION_SECRET ||
      (process.env.JWT_ACCESS_SECRET as string),
    SUPER_ADMIN_EMAIL: process.env.SUPER_ADMIN_EMAIL || "admin@bloodmate.local",
    SUPER_ADMIN_PASSWORD: process.env.SUPER_ADMIN_PASSWORD || "ChangeMe123!",
    FRONTEND_URL: process.env.FRONTEND_URL || "http://localhost:3000",
    FRONTEND_LOCALHOST_URL:
      process.env.FRONTEND_LOCALHOST_URL || "http://localhost:3000",
    CLOUDINARY: {
      CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || "",
      CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || "",
      CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || "",
    },
    EMAIL_SENDER: {
      SMTP_HOST: process.env.SMTP_HOST || "smtp.hostinger.com",
      SMTP_PORT: process.env.SMTP_PORT || "465",
      SMTP_USER: process.env.SMTP_USER || "",
      SMTP_PASS: process.env.SMTP_PASS || "",
      SMTP_FROM: process.env.SMTP_FROM || "noreply@bloodmate.local",
    },
    GEMINI: {
      API_KEY: process.env.GEMINI_API_KEY || "",
      MODEL: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    },
    REDIS: {
      HOST: process.env.REDIS_HOST || "",
      PORT: Number(process.env.REDIS_PORT || 6379),
      USERNAME: process.env.REDIS_USERNAME || "default",
      PASSWORD: process.env.REDIS_PASSWORD || "",
    },
    GOOGLE: {
      CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",
      CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || "",
      CALLBACK_URL:
        process.env.GOOGLE_CALLBACK_URL ||
        "http://localhost:5000/api/v1/auth/google/callback",
    },
    OTP_EXPIRES_MINUTES: Number(process.env.OTP_EXPIRES_MINUTES || 10),
    DONATION_COOLDOWN_DAYS: Number(process.env.DONATION_COOLDOWN_DAYS || 90),
  };
};

export const envVars = loadEnvVariables();
