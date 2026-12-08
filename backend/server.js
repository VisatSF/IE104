import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import { connectDB } from "./config/db.js";
import mongoose from "mongoose";
import { databaseReady } from "./middlewares/databaseReady.js";
import { warmupMapCache, hasFreshRestaurantResponse } from "./controllers/restaurantController.js";
import { warmupExploreCache } from "./controllers/exploreController.js";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import restaurantRoutes from "./routes/restaurantRoutes.js";
import postRoutes from "./routes/postRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET phải có ít nhất 32 ký tự");
}
const app = express();
app.disable("x-powered-by");
const PORT = process.env.PORT || 5000;

// Preload caches synchronously from local disk snapshots so requests respond in <2ms
warmupMapCache();
warmupExploreCache();

// Connect to MongoDB
connectDB();

// Permissive CORS for development (supports any localhost or 127.0.0.1 port like 5173, 5174, etc.)
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (
        /^http:\/\/localhost(:\d+)?$/.test(origin) ||
        /^http:\/\/127\.0\.0\.1(:\d+)?$/.test(origin) ||
        origin === process.env.CLIENT_URL
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

if (process.env.NODE_ENV !== "production") {
  app.use(morgan("dev"));
}

// Routes
app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.set('Cache-Control', 'no-store');
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "degraded",
    database: connected ? "connected" : "unavailable",
    message: connected ? "YumPath API is ready" : "Database connection is not ready",
    timestamp: new Date().toISOString(),
  });
});

app.use("/api/auth", databaseReady, authRoutes);
app.use("/api/users", databaseReady, userRoutes);
app.use("/api/restaurants", (req, res, next) => hasFreshRestaurantResponse(req) ? next() : databaseReady(req, res, next), restaurantRoutes);
app.use("/api/posts", databaseReady, postRoutes);
// Navigation and feature guidance do not need MongoDB; data and restaurant queries
// report their own unavailable state from the chat controller when the DB is down.
app.use("/api/chat", chatRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({ message: `API route not found: ${req.originalUrl}` });
});

// Global Error Handler
app.use((err, req, res, next) => {
  if (err.name === "MulterError") {
    return res.status(400).json({message: err.code === "LIMIT_FILE_SIZE" ? "Mỗi ảnh tối đa 10 MB" : "Mỗi review tối đa 10 ảnh, gửi trong trường images"});
  }
  console.error("Unhandled Error:", err);
  res.status(err.status || 500).json({
    message: err.message || "Lỗi máy chủ nội bộ",
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
});

app.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || "development"} mode on http://localhost:${PORT}`);
});
