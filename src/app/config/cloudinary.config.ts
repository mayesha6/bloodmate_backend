import { v2 as cloudinary, UploadApiResponse } from "cloudinary";
import stream from "stream";
import AppError from "../errorHelpers/AppError";
import { envVars } from "./env";

const isCloudinaryConfigured = Boolean(
  envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME &&
    envVars.CLOUDINARY.CLOUDINARY_API_KEY &&
    envVars.CLOUDINARY.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: envVars.CLOUDINARY.CLOUDINARY_CLOUD_NAME,
    api_key: envVars.CLOUDINARY.CLOUDINARY_API_KEY,
    api_secret: envVars.CLOUDINARY.CLOUDINARY_API_SECRET,
  });
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  mode: "cloudinary" | "preview";
}

/**
 * Uploads an in-memory file buffer to Cloudinary (replacing AWS S3).
 * Falls back to a safe preview placeholder if Cloudinary env credentials are absent in dev/demo.
 */
export const uploadBufferToCloudinary = async (
  buffer: Buffer,
  fileName: string,
  folder = "bloodmate"
): Promise<CloudinaryUploadResult> => {
  if (!isCloudinaryConfigured) {
    return {
      url: `https://res.cloudinary.com/demo/image/upload/bloodmate-preview/${encodeURIComponent(fileName)}`,
      publicId: `${folder}/preview-${Date.now()}`,
      mode: "preview",
    };
  }

  try {
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const publicId = `${fileName.replace(/\.[^/.]+$/, "")}-${Date.now()}`;
      const bufferStream = new stream.PassThrough();
      bufferStream.end(buffer);

      const uploadStream = cloudinary.uploader.upload_stream(
        {
          resource_type: "auto",
          public_id: publicId,
          folder,
        },
        (error, uploadResult) => {
          if (error || !uploadResult) {
            return reject(error || new Error("Cloudinary upload returned empty response"));
          }
          resolve(uploadResult);
        }
      );

      bufferStream.pipe(uploadStream);
    });

    return {
      url: result.secure_url,
      publicId: result.public_id,
      mode: "cloudinary",
    };
  } catch (error: any) {
    throw new AppError(500, `Cloudinary upload failed: ${error?.message || "Unknown error"}`);
  }
};

export const deleteFromCloudinary = async (publicId?: string | null): Promise<void> => {
  if (!publicId || !isCloudinaryConfigured || publicId.includes("preview-")) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error: any) {
    console.warn(`Cloudinary asset deletion warning (${publicId}):`, error?.message);
  }
};

export const cloudinaryClient = cloudinary;
