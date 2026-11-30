import ejs from "ejs";
import fs from "fs";
import nodemailer from "nodemailer";
import path from "path";
import { envVars } from "../config/env";

const resolveTemplatePath = (templateName: string): string => {
  const fileName = `${templateName}.ejs`;
  const candidates = [
    path.join(__dirname, "templates", fileName),
    path.join(process.cwd(), "src", "app", "utils", "templates", fileName),
    path.join(process.cwd(), "dist", "app", "utils", "templates", fileName),
  ];

  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error(`Email template not found: ${fileName}`);
  }
  return found;
};

const isSmtpConfigured = Boolean(
  envVars.EMAIL_SENDER.SMTP_USER &&
    envVars.EMAIL_SENDER.SMTP_PASS &&
    envVars.NODE_ENV !== "test"
);

const transporter = isSmtpConfigured
  ? nodemailer.createTransport({
      host: envVars.EMAIL_SENDER.SMTP_HOST,
      port: Number(envVars.EMAIL_SENDER.SMTP_PORT),
      secure: Number(envVars.EMAIL_SENDER.SMTP_PORT) === 465,
      auth: {
        user: envVars.EMAIL_SENDER.SMTP_USER,
        pass: envVars.EMAIL_SENDER.SMTP_PASS,
      },
      tls: {
        rejectUnauthorized: true,
      },
    })
  : null;

export interface SendEmailOptions {
  to: string;
  subject: string;
  templateName: string;
  templateData?: Record<string, any>;
}

export interface SendEmailResult {
  channel: "EMAIL" | "PREVIEW";
  deliveryStatus: "SENT" | "FAILED";
  messageId?: string;
  error?: string;
}

export const sendEmail = async ({
  to,
  subject,
  templateName,
  templateData = {},
}: SendEmailOptions): Promise<SendEmailResult> => {
  try {
    const templatePath = resolveTemplatePath(templateName);
    const html = await ejs.renderFile(templatePath, templateData);

    if (!transporter) {
      if (envVars.NODE_ENV !== "test") {
        console.log(`[Email PREVIEW] To: ${to} | Subject: ${subject}`);
      }
      return {
        channel: "PREVIEW",
        deliveryStatus: "SENT",
        messageId: `preview-${Date.now()}`,
      };
    }

    const info = await transporter.sendMail({
      from: `"BloodMate — Every Drop Matters" <${envVars.EMAIL_SENDER.SMTP_FROM}>`,
      to,
      subject,
      html,
    });

    return {
      channel: "EMAIL",
      deliveryStatus: "SENT",
      messageId: info.messageId,
    };
  } catch (error: any) {
    console.warn(`[Email Error] To: ${to} -> ${error?.message}`);
    return {
      channel: transporter ? "EMAIL" : "PREVIEW",
      deliveryStatus: "FAILED",
      error: error?.message || "Email delivery failed",
    };
  }
};
