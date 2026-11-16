# Tối ưu Maps theo tài liệu tham khảo — 14/11/2026

## Đã áp dụng
- Chuẩn hóa q1/q.1/q 1 thành quận 1; p.12 thành phường 12; TP. Thủ Đức thành Thủ Đức. Đồng bộ bước phân tích truy vấn frontend/backend.
- Cho phép khớp tiền tố từ cuối (ít nhất 3 ký tự) khi chưa có kết quả khớp chính xác: Bros Kor → Bros Korea. Đây là mở rộng kết quả tìm đang gõ, chưa phải một hộp autocomplete riêng.
- Không sửa gần đúng các token chứa số. Khu vực đánh số phải khớp nguyên cụm: quận 1 không phải quận 10 hoặc tên quán có số 1 ở quận khác.
- Lập chỉ mục vĩ độ trong bộ nhớ theo phiên dữ liệu, tìm bằng nhị phân, lọc hộp bao cầu rồi kiểm tra Haversine chính xác. Giữ thứ tự dữ liệu ban đầu và toàn bộ quán trong bán kính; không áp giới hạn 30 cho tìm kiếm bán kính.
- Giữ ưu tiên tên chính xác, phân loại ý định, khu vực, sửa chính tả dự phòng và xếp theo khoảng cách/đánh giá hiện có.

## Kiểm chứng
51 kiểm thử đạt; frontend build đạt. Kiểm thử đối chiếu chỉ mục vị trí với quét khoảng cách chính xác trên dữ liệu ngẫu nhiên, bao gồm vùng đổi kinh tuyến 180°, gần cực, bán kính 0 và nhiều mức bán kính.

Dữ liệu cục bộ: 6.791 bản ghi nguồn. Trung bình 100 lượt sau khi dựng chỉ mục, tại điểm thử 10.88/106.8:
- 3 km: 227 quán, quét cũ 0,336 ms, chỉ mục 0,056 ms.
- 5 km: 439 quán, quét cũ 0,331 ms, chỉ mục 0,105 ms.
- 10 km: 796 quán, quét cũ 0,317 ms, chỉ mục 0,214 ms.
Tất cả ID và thứ tự ứng viên bằng nhau. Đây chỉ là thời gian lọc bán kính, không phải tốc độ tải Maps toàn trang. Lượt xếp hạng đầu dựng dữ liệu tìm kiếm: cafe q1 88 ms; lượt tiếp Bros Kor 19 ms; quán ăn gần đây 17 ms. Không tuyên bố đạt dưới 50 ms trong mọi điều kiện.

## Đánh giá tài liệu
MGeo và ERNIE-GeoL là nghiên cứu thật về mô hình kết hợp văn bản/vị trí; ứng dụng này áp dụng nguyên tắc tách truy xuất và vị trí, không triển khai hoặc huấn luyện hai mô hình đó.
Tuyên bố phải thay Haversine/MongoDB bằng H3 không phải kết luận phổ quát. MongoDB có 2dsphere cho truy vấn cầu; H3 vẫn cần kiểm tra khoảng cách cuối để giữ đúng biên bán kính. Với quy mô hiện tại, chỉ mục bộ nhớ đơn giản tránh thêm dịch vụ/phụ thuộc.
Chưa triển khai vector review, giá, giờ mở cửa, điểm neo địa danh hay Telex. Payload Maps hiện chỉ có tên, phân loại, khu vực, tọa độ, ảnh và đánh giá tổng hợp; không tự gán tiện ích/giờ mở cửa hoặc địa chỉ quận còn thiếu. Phần đánh giá chất lượng có nhãn NDCG/MRR và so sánh Google cần tập chuẩn, chưa có nên không đưa ra số liệu giả.

Nguồn xác minh:
- https://arxiv.org/abs/2203.09127 (ERNIE-GeoL)
- https://doi.org/10.1145/3539618.3591728 (MGeo)
- https://www.mongodb.com/docs/manual/geospatial-queries/ (MongoDB geospatial)
