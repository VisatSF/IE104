# Tìm kiếm Maps

Chuẩn hóa chữ và dấu tiếng Việt; quy đổi coffee/cafe/cà phê, milk tea/trà sữa, BBQ, hotpot. Giữ từ khóa món/quán khi bỏ phần “gần đây”.

Loại món/quán là điều kiện bắt buộc trong tên hoặc loại hình. Các từ tên/khu vực còn lại đều phải khớp; sai chính tả chỉ dùng khi chưa có kết quả khớp đúng. Không thêm quán không liên quan để đủ 30.

Tìm loại quán: mọi quán cùng nhóm có ưu tiên văn bản như nhau, sau đó xếp khoảng cách tăng dần. Tìm tên: tên chính xác trước cụm tên, từ trong tên, từ trong khu vực/loại hình rồi lỗi gõ. Trong cùng mức khớp, khoảng cách trước đánh giá. Điểm đánh giá hiệu chỉnh với 20 lượt giả định 4 sao tránh quán 5 sao/1 lượt lấn át tùy tiện. Khi thiếu vị trí không suy đoán khoảng cách.

Bộ chuẩn hóa từng quán được ghi nhớ bằng WeakMap; khoảng cách vẫn tính theo vị trí hiện tại. Điểm bệnh viện, trạm y tế, ký túc xá, tuyển dụng, sửa xe loại khỏi kết quả quán; dữ liệu gốc không bị sửa.

Đo offline với 6.791 địa điểm, lấy Kochi Coffee làm điểm thử nghiệm (không phải vị trí người dùng): lần khởi tạo khoảng 91 ms; các truy vấn tiếp theo khoảng 3–12 ms. Chưa đo trên trình duyệt hoặc xác nhận độ chính xác của category trong nguồn dữ liệu. Backend Search giữ thuật toán riêng hiện có; thay đổi này áp dụng Maps.
