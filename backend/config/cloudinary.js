import "dotenv/config";
import { v2 as cloudinary } from "cloudinary";
import { Readable } from "stream";

// Ensure cloudinary is configured with environment variables
export const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  return cloudinary;
};

// Initial config
configureCloudinary();

/**
 * Upload buffer to Cloudinary using upload_stream
 * @param {Buffer} buffer - File buffer from multer memoryStorage
 * @param {String} folder - Cloudinary folder name (e.g. "yumpath/posts", "yumpath/avatars")
 * @returns {Promise<{secure_url: string, public_id: string}>}
 */
export const uploadBufferToCloudinary = (buffer, folder = "yumpath/posts") => {
  // Re-verify config before upload
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    Readable.from(buffer).pipe(uploadStream);
  });
};

export default cloudinary;
