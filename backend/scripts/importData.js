import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";
import dotenv from "dotenv";
import Restaurant from "../models/Restaurant.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "../.env") });

// Hỗ trợ truyền file JSON tùy chọn: node scripts/importData.js --file=TenFileMoi.json
const fileArg = process.argv.find((arg) => arg.startsWith("--file="));
const customFilePath = fileArg ? fileArg.slice(7) : null;

const JSON_FILE_PATH = customFilePath
  ? (path.isAbsolute(customFilePath) ? customFilePath : path.resolve(process.cwd(), customFilePath))
  : path.join(__dirname, "../../Reviews.Review_Final_fixed.json");

const importData = async () => {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri || mongoUri.includes("<username>")) {
      console.error("\n❌ LỖI: Chưa cấu hình MONGO_URI trong file backend/.env!");
      console.error("Vui lòng mở file backend/.env và thay thế <username> và <password> bằng thông tin MongoDB Atlas của bạn.\n");
      process.exit(1);
    }

    console.log("⏳ Đang kết nối tới MongoDB Atlas...");
    await mongoose.connect(mongoUri);
    console.log("✅ Đã kết nối thành công tới MongoDB Atlas!");

    if (!fs.existsSync(JSON_FILE_PATH)) {
      console.error(`❌ Không tìm thấy file JSON tại: ${JSON_FILE_PATH}`);
      console.error(`👉 Gợi ý: Hãy đặt file JSON vào thư mục gốc hoặc truyền cờ --file="duong_dan_file.json"`);
      process.exit(1);
    }

    console.log(`⏳ Đang đọc file dữ liệu từ: ${JSON_FILE_PATH}...`);
    const rawData = fs.readFileSync(JSON_FILE_PATH, "utf8");
    const jsonItems = JSON.parse(rawData);
    console.log(`✅ Đã đọc thành công ${jsonItems.length} quán ăn từ file JSON.`);

    // Xóa dữ liệu cũ nếu muốn làm mới hoàn toàn
    const shouldClean = process.argv.includes("--clean");
    if (shouldClean) {
      console.log("🧹 Đang xóa sạch toàn bộ dữ liệu quán ăn cũ trong collection...");
      await Restaurant.deleteMany({});
      console.log("✅ Đã dọn dẹp sạch collection restaurants cũ!");
    }

    console.log("⏳ Đang chuẩn bị định dạng dữ liệu (bóc tách ObjectId & GeoJSON)...");
    const formattedDocs = jsonItems.map((item) => {
      let id = item._id?.$oid || item._id;
      if (id && mongoose.Types.ObjectId.isValid(id)) {
        id = new mongoose.Types.ObjectId(id);
      } else {
        id = new mongoose.Types.ObjectId();
      }

      return {
        _id: id,
        name: item.name || "Chưa đặt tên",
        location: {
          type: "Point",
          coordinates: item.location?.coordinates || [106.7, 10.7],
        },
        rating: Number(item.rating) || 0,
        total_reviews: Number(item.total_reviews) || 0,
        image_url: item.image_url || "",
        source_url: item.source_url || "",
        district: item.district || "",
        category: item.category || "",
        reviews: Array.isArray(item.reviews)
          ? item.reviews.map((r) => ({
              reviewer_name: r.reviewer_name || "",
              rating: r.rating || "",
              relative_time: r.relative_time || "",
              content: r.content || "",
              images: Array.isArray(r.images) ? r.images : [],
            }))
          : [],
      };
    });

    console.log(`⏳ Bắt đầu nạp ${formattedDocs.length} quán ăn vào MongoDB Atlas...`);
    const BATCH_SIZE = 500;
    let insertedCount = 0;

    for (let i = 0; i < formattedDocs.length; i += BATCH_SIZE) {
      const batch = formattedDocs.slice(i, i + BATCH_SIZE);
      try {
        const result = await Restaurant.insertMany(batch, { ordered: false });
        insertedCount += result.length;
      } catch (err) {
        // Handle duplicate key errors or partial inserts gracefully
        if (err.insertedDocs) {
          insertedCount += err.insertedDocs.length;
        } else {
          console.warn(`Cảnh báo tại batch ${i}-${i + BATCH_SIZE}:`, err.message);
        }
      }
      const percent = Math.min(100, Math.round(((i + batch.length) / formattedDocs.length) * 100));
      process.stdout.write(`\r👉 Tiến độ nạp: ${insertedCount}/${formattedDocs.length} (${percent}%)`);
    }

    console.log(`\n\n🎉 HOÀN THÀNH XUẤT SẮC! Đã nạp thành công ${insertedCount} quán ăn lên MongoDB Atlas.`);
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Đã xảy ra lỗi trong quá trình import:", error);
    process.exit(1);
  }
};

importData();
