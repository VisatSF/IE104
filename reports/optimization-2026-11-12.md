# Rà soát và tối ưu ngày 12/11/2026

## Phạm vi đã đọc và sửa
- Luồng tìm kiếm, xếp hạng Maps, bộ lọc, tải dữ liệu và API nhà hàng.
- Cách gọi API frontend, xác thực, danh sách bài viết/review, cơ chế cache, phân trang và chỉ mục hiện có.
- Không sửa dữ liệu nhà hàng/review, không thay đổi bộ lọc bán kính, phân trang hay giới hạn kết quả đã thống nhất.

## Thay đổi
- Giữ hàm Levenshtein cũ; thêm khoảng cách nhận diện đảo hai ký tự liền kề để phục hồi lỗi gõ như cofefe, pizaz, kohci. Đồng nghĩa cà phê/coffee, trà sữa/milk tea, BBQ/đồ nướng được nhận diện trên tìm kiếm API.
- Lập dữ liệu tìm kiếm chuẩn hóa có giới hạn bộ nhớ; phân tích từ khóa một lần mỗi lượt; dùng lại phép so sánh từ lặp lại. Maps vẫn ưu tiên khớp chính xác, không thêm tên quán gần giống khi đã có khớp chính xác; giữ ràng buộc khu vực.
- Gộp yêu cầu đọc đồng thời cho cùng tài khoản/đường dẫn/tham số. Xóa sau khi hoàn thành hoặc lỗi; không thêm cache dữ liệu cũ. Chỉ áp dụng các API đọc đã chọn, không gộp thao tác ghi.
- /auth/me dùng tài khoản đã được middleware xác thực tải, giữ nguyên populate quán/bài yêu thích, giảm một truy vấn User.
- Trang tìm kiếm đợi ngừng gõ 250 ms; bỏ phản hồi cũ sau khi từ khóa/bộ lọc đổi hoặc trang bị đóng.
- Bộ lọc Maps dùng thẻ trắng, màu navy/beige/vàng và font chung. Mức đánh giá thành 4 lựa chọn trực tiếp với nhãn trợ năng; bán kính thành công tắc. Không thay đổi ngưỡng lọc.

## Kiểm chứng
- 43 kiểm thử backend đạt, bao gồm từ khóa đúng/sai, từ đồng nghĩa, đảo chữ, khu vực, cache, phân trang, bán kính, review và tương tác.
- Build frontend thành công; còn cảnh báo kích thước gói Mapbox lớn.
- Đã mở giao diện thật và xác nhận chọn mức 4 sao hoạt động, không có menu xổ xuống che nút áp dụng.
- API localhost đọc đủ 6.771 địa điểm: 91 ms và 38 ms trong hai lần đo (cache đã hoạt động). Featured: 67 ms. Tìm cofefe lần đo đầu: 2.797 ms, 1.122 kết quả, 12 bài/trang. Đây không phải cam kết thời gian tải toàn trang.
- Đối chiếu thuật toán trên 6.791 bản ghi file gốc: không mất kết quả cũ trong 6 truy vấn thử. Thủ Đức: 51,2 → 7 ms; bún bò Huế: 44,7 → 4,5 ms; pizza: 52,2 → 15,3 ms. Lượt đầu dựng dữ liệu kochi coffee: 70,6 → 74,6 ms. Từ khóa gõ sai có thể thêm kết quả theo yêu cầu. Đo một lượt trên máy hiện tại, không phải benchmark tải đồng thời.

## Giới hạn
Chưa kiểm thử tải nhiều người đồng thời, toàn bộ hành trình đăng nhập/upload trên trình duyệt hay mọi biến thể từ khóa. Cơ sở dữ liệu từ xa, ảnh và nền Mapbox vẫn phụ thuộc mạng. Không khẳng định toàn bộ hệ thống đã tối ưu tuyệt đối hoặc mọi truy vấn giữ nguyên danh sách vì chức năng sửa sai chính tả chủ động mở rộng kết quả.

## Tham khảo
Google công khai các nguyên tắc hiểu từ khóa, sửa chính tả và từ đồng nghĩa; không công khai toàn bộ thuật toán. Áp dụng các nguyên tắc phù hợp cho dữ liệu quán, không triển khai hay tuyên bố sao chép thuật toán Google.
https://www.google.com/intl/en_us/search/howsearchworks/how-search-works/ranking-results/
