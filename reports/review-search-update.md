# Review, Khám phá và tìm kiếm

- Review trên Khám phá: tối đa 10 ảnh, mỗi ảnh 10 MB, xem trước và xóa từng ảnh; gallery cuộn ngang, mở ảnh gốc. Nội dung bắt buộc, đánh giá 1–5 sao.
- Gắn nhà hàng bằng tìm tên; backend xác nhận nhà hàng tồn tại trước khi upload. Tag dẫn tới trang nhà hàng. Bình luận dưới bài giữ nguyên.
- Khám phá ưu tiên review theo 20 nhà hàng xem/tương tác gần nhất, quán yêu thích và bài thích/lưu. Lịch sử xem lưu trong trình duyệt, tách theo tài khoản, chưa đồng bộ giữa thiết bị. Bài không phù hợp sở thích được xáo trộn; tài khoản chưa có tín hiệu nhận thứ tự ngẫu nhiên. Không tự tạo review giả khi database trống.
- Search và Maps giữ khớp chuỗi, bổ sung Levenshtein theo từng từ, không phân biệt dấu tiếng Việt. Từ dưới 4 ký tự yêu cầu chính xác; 4–7 cho phép 1 lỗi; dài hơn cho phép 2 lỗi. Bộ lọc khác giữ nguyên.
- Chỉ mục tên tìm gần đúng cache 60 giây, không tải reviews để tính khoảng cách. Không thay đổi luồng tải maps không có từ khóa.

Kiểm tra: 15 test backend đạt, bao gồm tính tương đồng Search/Maps, giới hạn ảnh, tag không hợp lệ, ưu tiên và random review. Frontend build đạt. Chưa gửi ảnh thật lên Cloudinary hoặc kiểm tra tương tác bằng trình duyệt.
