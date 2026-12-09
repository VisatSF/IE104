# YumPath 🍜

Ứng dụng web khám phá ẩm thực, tìm kiếm quán ăn trên bản đồ và chia sẻ trải nghiệm ăn uống tại TP. Hồ Chí Minh (**Đồ án môn IE104**).

---

## ✨ Tính năng chính

- **Trang chủ & Quán nổi bật:** Hiển thị danh sách các quán ăn nổi bật có phân trang.
- **Tìm kiếm & Bộ lọc:** Tìm kiếm quán ăn theo từ khóa, lọc theo quận, loại hình/thể loại, mức đánh giá và sắp xếp kết quả.
- **Bản đồ ẩm thực (Mapbox):** Xem vị trí quán ăn trực quan trên bản đồ, tìm quán ăn lân cận theo tọa độ (`2dsphere`) và hỗ trợ chỉ đường.
- **Cộng đồng (Feed):** Đăng bài viết chia sẻ địa điểm ăn uống kèm nhiều hình ảnh (lưu trữ trên Cloudinary), tương tác thích (like) và bình luận.
- **Yêu thích (Favorites):** Lưu lại các quán ăn và bài viết yêu thích vào tài khoản cá nhân.
- **Xác thực & Hồ sơ người dùng:** Đăng ký, đăng nhập bằng JWT, cập nhật hồ sơ cá nhân, ảnh đại diện và xem trang cá nhân công khai.
- **YumAI:** Trợ lý ẩm thực và hướng dẫn sử dụng, mở khóa sau khi đăng nhập.

---

## 🛠️ Công nghệ sử dụng

### Frontend (`frontend/`)
- **Framework:** React 19, Vite 8
- **Routing & HTTP:** React Router v7, Axios
- **UI & Styling:** Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Lucide React
- **Bản đồ:** Mapbox GL JS (`mapbox-gl`, `react-map-gl`)
- **Linter:** Oxlint

### Backend (`backend/`)
- **Runtime & Framework:** Node.js (ES Modules), Express 4
- **Database:** MongoDB & Mongoose 8 (hỗ trợ GeoJSON `2dsphere` index)
- **Xác thực & Bảo mật:** JSON Web Token (`jsonwebtoken`), `bcryptjs`, CORS
- **Upload & Lưu trữ ảnh:** Multer, Cloudinary

---

## 📁 Cấu trúc thư mục

```text
IE104/
├── backend/                # RESTful API server (Node.js + Express + MongoDB)
│   ├── config/             # Cấu hình kết nối DB, Cloudinary
│   ├── controllers/        # Xử lý logic nghiệp vụ
│   ├── data/               # Dữ liệu quán ăn & cache snapshot
│   ├── middlewares/        # Middleware xác thực, kiểm tra DB, upload
│   ├── models/             # Mongoose schemas (User, Restaurant, Post, ...)
│   ├── routes/             # Định tuyến API (/api/auth, /api/users, /api/restaurants, /api/posts)
│   ├── scripts/            # Script nạp dữ liệu (importData.js)
│   ├── tests/              # Unit/integration tests
│   └── server.js           # Entry point của backend
├── frontend/               # Ứng dụng React + Vite
│   ├── public/             # Tài nguyên tĩnh
│   └── src/
│       ├── components/     # Các component giao diện & bản đồ
│       ├── hooks/          # Custom React hooks
│       ├── pages/          # Các trang (Home, Search, Map, Feed, Favourite, User, ...)
│       └── services/       # Cấu hình gọi API (Axios)
├── LICENSE                 # Apache License 2.0
└── README.md
```

---

## 🚀 Hướng dẫn cài đặt và chạy dự án

### Yêu cầu hệ thống
- **Node.js** (khuyên dùng v20 trở lên) & **npm**
- Tài khoản **MongoDB Atlas** (hoặc MongoDB local)
- Tài khoản **Cloudinary** (để upload ảnh bài viết và avatar)
- **Mapbox Access Token** (để hiển thị bản đồ và chỉ đường ở frontend)

---

### 1. Cài đặt Backend

```bash
cd backend
npm install
```

Tạo file `.env` trong thư mục `backend/` dựa trên `backend/.env.example`:

```env
PORT=5000
NODE_ENV=development

# MongoDB Connection URI
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxx.mongodb.net/YumPath?retryWrites=true&w=majority

# JWT Secret (bắt buộc tối thiểu 32 ký tự)
JWT_SECRET=yumpath_super_secret_jwt_key_2026_change_me
JWT_EXPIRE=30d

# Cloudinary Credentials
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

# Frontend URL for CORS
CLIENT_URL=http://localhost:5173
```

Nạp dữ liệu quán ăn mẫu vào MongoDB (chỉ cần chạy lần đầu):

```bash
npm run import-data
# Hoặc xóa dữ liệu cũ và nạp lại:
# node scripts/importData.js --clean
```

Khởi chạy server Backend:

```bash
# Chế độ phát triển (tự reload khi sửa code)
npm run dev

# Hoặc chế độ thường
npm start
```

Backend sẽ chạy tại `http://localhost:5000` (kiểm tra trạng thái tại `GET /api/health`).

---

### 2. Cài đặt Frontend

Mở một terminal mới:

```bash
cd frontend
npm install
```

Tạo file `.env` trong thư mục `frontend/`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_MAPBOX_TOKEN=your_mapbox_access_token
```

Khởi chạy ứng dụng Frontend:

```bash
npm run dev
```

Frontend mặc định sẽ chạy tại `http://localhost:5173`.

---

## 📜 Các lệnh hữu ích khác

### Backend (`cd backend`)
- `node --test tests/pagination.test.js`: Chạy kiểm thử quy tắc phân trang.

### Frontend (`cd frontend`)
- `npm run build`: Build bản production ra thư mục `dist/`.
- `npm run lint`: Kiểm tra lỗi code bằng Oxlint.
- `npm run preview`: Xem trước bản build production.

---

## 📡 Tổng quan API Backend

Chi tiết các endpoint xem thêm tại [backend/README.md](backend/README.md).

- **Auth (`/api/auth`):** Đăng ký, đăng nhập, lấy thông tin tài khoản hiện tại.
- **Users (`/api/users`):** Cập nhật hồ sơ, quản lý quán ăn và bài viết yêu thích.
- **Restaurants (`/api/restaurants`):** Danh sách quán ăn, quán nổi bật, chi tiết quán, tìm quán lân cận (`/nearby`), bộ lọc (`/meta/filters`).
- **Posts (`/api/posts`):** Xem feed bài viết, đăng bài kèm ảnh, thích, bình luận, xóa bài viết.
- **YumAI (`/api/chat`):** Chat với trợ lý AI bằng phiên đăng nhập hợp lệ.

---

## 📄 Giấy phép

Dự án được phát hành theo giấy phép **Apache License 2.0** — xem chi tiết tại file [LICENSE](LICENSE).
