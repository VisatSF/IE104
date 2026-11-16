# Chuyển logic Maps sang tìm theo nhu cầu + review

Đã nối luồng: phân tích từ khóa/khu vực/nhu cầu → lọc loại quán, sao, bán kính → xếp hạng tên quán → kiểm tra bằng chứng review → kết hợp thứ tự văn bản, khoảng cách giảm dần theo exp(-d/5), đánh giá Bayesian → hiển thị kèm trích đoạn.

Chỉ tìm tên/loại quán vẫn chạy bằng dữ liệu Maps nhẹ. Khi có nhu cầu, frontend mới tải /api/restaurants/map/review-signals. Backend xây hồ sơ từ review gốc và bài đăng gắn quán, cache 60 giây, không sửa dữ liệu nguồn. Frontend tải lại hồ sơ hết hạn khi đổi truy vấn. Kết quả có đủ mọi nhu cầu được yêu cầu; giới hạn 30 cho tìm thường, không giới hạn khi bật bán kính.

Hỗ trợ: yên tĩnh, ổ cắm, học tập/làm việc/deadline, đậu ô tô, giá bình dân/giá sinh viên. Các trường hợp phủ định, thiếu hoặc mong muốn tiện ích trong review được bỏ qua theo quy tắc thận trọng. Mỗi tín hiệu giữ trích đoạn làm căn cứ. Quy tắc chưa hiểu được mọi phủ định hay mỉa mai; review cũng có thể cũ hoặc mâu thuẫn.

Giờ mở cửa, mức tiền cụ thể, yêu cầu loại trừ tiện ích chưa có dữ liệu để lọc chính xác: giao diện thông báo rõ và chỉ tìm theo phần yêu cầu còn lại. Không coi review nhắc mở đêm là xác nhận đang mở cửa.

Đây là truy xuất dựa trên cụm từ và bằng chứng review kết hợp vị trí, không phải BGE-M3, MGeo, ERNIE-GeoL, H3 hay LambdaMART đã huấn luyện. Chưa có hạ tầng vector hoặc bộ nhãn đánh giá để tuyên bố tương đương các mô hình đó.

Đối chiếu offline trên 6.791 bản ghi: trích được 2.593 hồ sơ có tín hiệu; dựng hồ sơ khoảng 1.232 ms trên máy hiện tại. Các truy vấn cà phê yên tĩnh/có ổ cắm trả được kết quả với trích đoạn review thật. Dữ liệu có nhãn sai: đã loại một số tên doanh nghiệp quảng cáo/trường học khỏi tìm quán chung; các trường hợp không rõ vẫn cần làm sạch dữ liệu.

Backend cổng 5000 không chạy lúc kiểm tra; chưa xác minh endpoint mới với MongoDB hoặc giao diện end-to-end trong lần này. API được kiểm thử bằng mock truy vấn gồm cả review gốc và bài người dùng. Thời gian dựng hồ sơ offline không phải độ trễ API.
