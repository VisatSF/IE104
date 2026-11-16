import { startMapRefresh } from "../controllers/restaurantController.js";
import mongoose from "mongoose";
import Restaurant from "../models/Restaurant.js";
import User from "../models/User.js";
import Post from "../models/Post.js";

let retryTimer;
let connecting = false;
let failures = 0;
export const connectDB = async () => {
  if (connecting || mongoose.connection.readyState === 1) return;
  connecting = true;
  clearTimeout(retryTimer);
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri || mongoUri.includes("<username>")) {
      console.warn("⚠️ CẢNH BÁO: Chưa cấu hình MONGO_URI hợp lệ trong backend/.env!");
      return;
    }
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 20000,
      connectTimeoutMS: 15000,
      maxPoolSize: 50,
      waitQueueTimeoutMS: 30000,
      autoIndex: false,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    failures = 0;

    // Start background map refresh after 3 minutes so server startup is completely quiet and fast
    setTimeout(() => {
      if (mongoose.connection.readyState === 1) {
        startMapRefresh();
      }
    }, 180000).unref?.();
  } catch (error) {
    await mongoose.disconnect().catch(() => {});
    const delay = Math.min(30000, 5000 * 2 ** Math.min(failures++, 3));
    console.warn(`MongoDB chưa kết nối (${error.name}); thử lại sau ${delay / 1000} giây.`);
    // The driver reconnects after an established connection drops, but not
    // after the initial mongoose.connect() fails.
    retryTimer = setTimeout(() => { void connectDB(); }, delay);
    retryTimer.unref();
  } finally {
    connecting = false;
  }
};
