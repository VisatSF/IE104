# YumPath Backend API 🍜

Hệ thống Backend RESTful API hoàn chỉnh cho dự án **YumPath (IE104 Final)**:
- **Xác thực người dùng (Auth):** Đăng ký, đăng nhập JWT, hash mật khẩu bằng `bcryptjs`.
- **Yêu thích (Favorites):** Lưu trữ quán ăn và bài viết yêu thích trực tiếp vào tài khoản người dùng trên MongoDB Atlas.
- **Bài viết & Hình ảnh (Posts & Cloudinary):** Đăng bài viết chia sẻ ẩm thực kèm tải ảnh trực tiếp lên Cloudinary CDN.
- **Quán ăn & Bản đồ (Restaurants & GeoJSON):** Quản lý 6.791 quán ăn tại TP.HCM, hỗ trợ text search, lọc theo quận, thể loại, phân trang và tìm kiếm theo tọa độ địa lý `2dsphere` cho Mapbox.

---

## 🚀 Hướng dẫn khởi chạy

### Bước 1: Điền thông tin vào file `.env`
Mở file `backend/.env` và cập nhật thông tin tài khoản của bạn:

```env
PORT=5000
NODE_ENV=development

# 1. MongoDB Atlas Connection URI
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxx.mongodb.net/YumPath?retryWrites=true&w=majority

# 2. JWT Secret
JWT_SECRET=yumpath_super_secret_jwt_key_2026

# 3. Cloudinary (Lấy từ Dashboard Cloudinary)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# 4. Frontend URL
CLIENT_URL=http://localhost:5173
```

---

### Bước 2: Nạp dữ liệu 6.791 quán ăn vào MongoDB Atlas
Sau khi đã điền `MONGO_URI`, chạy lệnh sau từ thư mục `backend`:

```bash
npm run import-data
```
*(Nếu muốn xóa dữ liệu cũ và nạp lại từ đầu: `node scripts/importData.js --clean`)*

---

### Bước 3: Khởi động Server Backend
```bash
# Chế độ phát triển (tự reload khi sửa code)
npm run dev

# Hoặc chế độ thường
npm start
```
Server sẽ chạy tại: `http://localhost:5000`

---

## 📡 Danh sách API chính

### 🔐 1. Authentication (`/api/auth`)
* `POST /api/auth/register` - Đăng ký tài khoản mới (`username`, `email`, `password`, `fullName`).
* `POST /api/auth/login` - Đăng nhập bằng `username`/`email` + `password`.
* `GET /api/auth/me` - Lấy thông tin tài khoản đang đăng nhập (Bearer Token).

### 👤 2. User & Favorites (`/api/users`)
* `PUT /api/users/profile` - Cập nhật `fullName`, `bio`, hoặc tải ảnh đại diện `avatar` lên Cloudinary.
* `GET /api/users/favorites` - Lấy toàn bộ danh sách quán ăn và bài viết mà user đã lưu.
* `POST /api/users/favorites/restaurant/:id` - Thêm hoặc xóa quán ăn khỏi mục yêu thích (Toggle).
* `POST /api/users/favorites/post/:id` - Thêm hoặc xóa bài viết khỏi mục đã lưu (Toggle).

### 🍲 3. Quán ăn (`/api/restaurants`)
* `GET /api/restaurants` - Lấy danh sách quán có phân trang (`?page=1&limit=12&search=...&district=...&category=...&minRating=4&sort=rating`).
* `GET /api/restaurants/featured` - Lấy top các quán ăn nổi bật cho trang chủ.
* `GET /api/restaurants/:id` - Chi tiết một quán ăn kèm danh sách review thực khách.
* `GET /api/restaurants/nearby` - Tìm quán ăn theo tọa độ (`?lng=...&lat=...&radiusKm=5`).
* `GET /api/restaurants/meta/filters` - Lấy danh sách toàn bộ các quận và thể loại để làm bộ lọc.

### 📝 4. Bài viết cộng đồng (`/api/posts`)
* `GET /api/posts` - Lấy danh sách feed bài viết (`?page=1&limit=10&sort=newest`).
* `POST /api/posts` - Đăng bài viết mới kèm ảnh (hỗ trợ upload nhiều ảnh lên Cloudinary qua FormData).
* `POST /api/posts/:id/like` - Thả tim / bỏ tim bài viết.
* `POST /api/posts/:id/comment` - Bình luận bài viết.
* `DELETE /api/posts/:id` - Xóa bài viết (chỉ tác giả hoặc admin).

### 🤖 5. YumAI (`/api/chat`)
* `POST /api/chat` - Gửi câu hỏi cho YumAI (bắt buộc Bearer token đăng nhập).

## Cập nhật giới hạn kết quả ngày 10 tháng 11 năm 2026

- API danh sách quán, bản đồ, quán nổi bật, nearby và bài viết không còn trần số lượng kết quả cố định.
- Không truyền `limit`, hoặc truyền `limit=all` / `limit=0`: trả tất cả bản ghi thỏa bộ lọc. Với API phân trang, `page` được chuẩn hóa thành 1.
- Truyền `limit` nguyên dương để chủ động phân trang; không còn ép tối đa 50, 100 hoặc 2000. `page` và `limit` không hợp lệ trả HTTP 400.
- Trang bản đồ và feed không gửi mức cắt 1500 hoặc 20 nữa. Trang tìm kiếm tiếp tục phân trang và truy cập đầy đủ kết quả qua các trang.
- Các điều kiện lọc (tọa độ, bán kính, điểm, ảnh) vẫn áp dụng. Giới hạn upload và nội dung vẫn giữ nguyên.
- Dữ liệu bản đồ vẫn chỉ lấy các trường tóm tắt, không kèm toàn bộ review.
- Kiểm thử quy tắc phân trang: `node --test tests/pagination.test.js` trong thư mục backend.

### Quán nổi bật có phân trang
`GET /api/restaurants/featured?page=1` trả tối đa 12 quán mỗi trang (cố định), kèm `page`, `pages`, `total`, `count`. Tham số `limit` không ghi đè kích thước này. Trang chủ hỗ trợ số trang, dấu ba chấm, Trước, Sau và Cuối. Các API bản đồ và danh sách khác giữ cơ chế đã mô tả ở trên.
