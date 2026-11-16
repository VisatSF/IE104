from docx import Document
from docx.shared import Cm, Pt, RGBColor
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from pathlib import Path
D=Document(); sec=D.sections[0]; sec.page_height=Cm(29.7);sec.page_width=Cm(21)
sec.top_margin=sec.bottom_margin=Cm(2);sec.left_margin=Cm(2.4);sec.right_margin=Cm(2)
for name in ['Normal','Title','Subtitle','Heading 1','Heading 2']:
 s=D.styles[name];s.font.name='Times New Roman';s.font.color.rgb=RGBColor(0,0,0)
 s.font.size=Pt(12 if name=='Normal' else 22 if name=='Title' else 15 if name=='Heading 1' else 13)
 s.paragraph_format.space_after=Pt(7);s.paragraph_format.line_spacing=1.12
D.styles['Normal'].paragraph_format.widow_control=True
foot=sec.footer.paragraphs[0];foot.alignment=2
foot.add_run('YumPath  |  ')
f=OxmlElement('w:fldSimple');f.set(qn('w:instr'),'PAGE');foot._p.append(f)
def p(t):D.add_paragraph(t)
def h(t):D.add_heading(t,2)
def page(t):D.add_page_break();D.add_heading(t,1)
def table(headers, rows, widths):
 t=D.add_table(rows=1, cols=len(headers));t.autofit=False
 for c,w in zip(t.columns,widths):c.width=Cm(w)
 for c,v in zip(t.rows[0].cells,headers):c.text=v
 for row in rows:
  for c,v in zip(t.add_row().cells,row):c.text=v
 for i,row in enumerate(t.rows):
  pr=row._tr.get_or_add_trPr();pr.append(OxmlElement('w:cantSplit'))
  if i==0:pr.append(OxmlElement('w:tblHeader'))
  for c in row.cells:
   cp=c._tc.get_or_add_tcPr();b=OxmlElement('w:tcBorders')
   for edge in ['top','left','bottom','right']:
    e=OxmlElement('w:'+edge);e.set(qn('w:val'),'single');e.set(qn('w:sz'),'4');e.set(qn('w:color'),'D9D9D9');b.append(e)
   cp.append(b)
   sh=OxmlElement('w:shd');sh.set(qn('w:fill'),'E8EDF2' if i==0 else 'FFFFFF');cp.append(sh)
   for pp in c.paragraphs:
    pp.paragraph_format.space_before=Pt(4);pp.paragraph_format.space_after=Pt(4)
    for r in pp.runs:r.font.size=Pt(10.5);r.bold=i==0
 return t
D.add_paragraph('Báo cáo tiến độ đồ án YumPath', 'Title')
p('Môn học IE104 • Cập nhật ngày 10 tháng 11 năm 2026')
h('1 Tổng quan tiến độ')
p('YumPath là ứng dụng web hỗ trợ khám phá quán ăn tại TP Hồ Chí Minh, tìm kiếm theo nhu cầu, xem đánh giá, lưu địa điểm yêu thích và chia sẻ trải nghiệm ẩm thực. Hệ thống đã có mã nguồn cho các luồng chức năng chính, backend REST API, mô hình dữ liệu MongoDB và tích hợp bản đồ cùng dịch vụ lưu ảnh.')
p('Kết quả nổi bật của giai đoạn hiện tại là chuyển trang tìm kiếm và bản đồ sang lấy dữ liệu qua API, sửa một số logic backend và giảm đáng kể dung lượng JavaScript của frontend. Dự án đang ở giai đoạn hoàn thiện tích hợp và kiểm thử; chưa đủ căn cứ để xác nhận đã sẵn sàng triển khai chính thức.')
table(['Hạng mục','Trạng thái hiện tại'],[
('Giao diện và điều hướng','Đã có trang chủ, tìm kiếm, bản đồ, chi tiết quán, cộng đồng, yêu thích và hồ sơ.'),
('Backend và dữ liệu','Đã có API xác thực, người dùng, quán ăn, bài viết; mô hình User, Restaurant, Post.'),
('Kết nối frontend với API','Tìm kiếm và bản đồ đã dùng API; không còn import bộ JSON quán ăn trong frontend/src.'),
('Kiểm tra mã nguồn','Build frontend đạt; lint còn 14 cảnh báo; 17 file backend qua kiểm tra cú pháp.'),
('Kiểm thử tích hợp','Cần kiểm tra trực tiếp MongoDB, Cloudinary, Mapbox và các luồng nghiệp vụ.'),
('Tìm kiếm gần đúng','Đã gỡ theo quyết định điều chỉnh phạm vi; không nằm trong chức năng hiện tại.')],[4.4,12.2])
h('Mục tiêu của giai đoạn tiếp theo')
p('Ưu tiên xác minh các luồng sử dụng xuyên suốt và độ chính xác của dữ liệu. Sau đó chuẩn hóa xử lý lỗi, hoàn thiện giao diện trên thiết bị di động và chuẩn bị kịch bản demo có kết quả kiểm thử đối chiếu. Chưa quy đổi tiến độ thành phần trăm do chưa có danh sách nghiệm thu và trọng số thống nhất.')
page('2 Kiến trúc và tổ chức dữ liệu')
h('2 1 Các thành phần hệ thống')
p('Frontend sử dụng React, Vite, React Router và Tailwind CSS. Các trang được chia thành component theo nhóm chức năng; hook quản lý tìm kiếm, bài viết, vị trí và bản đồ. Lớp services/api.js sử dụng Axios để gọi backend, kèm Bearer token khi có phiên đăng nhập.')
p('Backend sử dụng Node.js và Express, tổ chức theo routes, controllers, models, middlewares và config. Routes ánh xạ endpoint; controllers xử lý nghiệp vụ; Mongoose mô tả cấu trúc và truy vấn MongoDB. Middleware thực hiện kiểm tra token và tiếp nhận ảnh tải lên.')
p('Luồng dữ liệu chính: người dùng thao tác trên React → Axios gửi HTTP request → Express xác thực và xử lý → Mongoose truy vấn MongoDB → backend trả JSON → frontend cập nhật giao diện. Ảnh bài viết và ảnh đại diện đi qua Multer rồi được đưa lên Cloudinary. Bản đồ và chỉ đường dùng Mapbox.')
h('2 2 Mô hình dữ liệu')
table(['Thực thể','Nội dung và quan hệ chính'],[
('User','Tên đăng nhập, email, mật khẩu băm, hồ sơ, vai trò user/admin; tham chiếu quán và bài viết yêu thích.'),
('Restaurant','Tên quán, loại quán, khu vực, điểm và số lượt đánh giá, ảnh, nguồn dữ liệu, vị trí GeoJSON; chứa các review nhập từ dữ liệu.'),
('Post','Tác giả tham chiếu User; có thể gắn Restaurant; nội dung, điểm đánh giá, ảnh, lượt thích, lượt lưu và bình luận.')],[3.1,13.5])
p('Restaurant khai báo chỉ mục 2dsphere để truy vấn địa lý, cùng các chỉ mục phục vụ tên, loại quán, khu vực và xếp hạng. User có ràng buộc duy nhất cho username và email. Các mô hình chính có timestamps để theo dõi thời điểm tạo và cập nhật.')
h('2 3 Chuẩn bị và nhập dữ liệu')
p('Script backend/scripts/importData.js đọc JSON, chuyển ObjectId và GeoJSON, chuẩn hóa các trường và nhập theo lô 500 bản ghi. Script hỗ trợ --file để chọn tệp và --clean để làm mới collection. README mô tả bộ dữ liệu 6.791 quán; con số bản ghi đang có thực tế trên MongoDB chưa được xác minh trong đợt kiểm tra này.')
p('Cần rà soát tọa độ thiếu vì script hiện dùng tọa độ mặc định khi không có dữ liệu. Việc dùng vị trí thay thế có thể làm sai kết quả tìm quán gần đây. Bài viết cộng đồng và review trong Restaurant hiện là hai nguồn dữ liệu khác nhau; chưa xác nhận cơ chế tổng hợp lại điểm quán từ bài viết mới.')
page('3 Tiến độ triển khai backend')
h('3 1 Xác thực và quản lý người dùng')
p('Đã có đăng ký, đăng nhập bằng email hoặc username và lấy thông tin tài khoản hiện tại. Mật khẩu được băm bằng bcrypt trước khi lưu; trường password mặc định không được trả về trong truy vấn. JWT được cấp với thời hạn mặc định 30 ngày và được kiểm tra ở middleware bảo vệ API.')
p('Backend đã bỏ secret dự phòng và kiểm tra JWT_SECRET tối thiểu 32 ký tự lúc khởi động. Mã hiện tại kiểm tra username tối thiểu 3 ký tự, định dạng email và mật khẩu tối thiểu 6 ký tự khi đăng ký. Hồ sơ hỗ trợ cập nhật tên hiển thị, tiểu sử và ảnh đại diện. Quyền xóa bài viết được giới hạn cho tác giả hoặc admin.')
h('3 2 Tra cứu quán ăn và dữ liệu bản đồ')
p('API danh sách hỗ trợ từ khóa, nhiều khu vực, nhiều loại quán, điểm tối thiểu, điều kiện có ảnh, sắp xếp và phân trang. Các nhóm điều kiện được kết hợp bằng AND; điều kiện tên hoặc khu vực hoặc loại quán nằm trong nhóm OR riêng. Cách này khắc phục việc bật bộ lọc ảnh làm mở rộng kết quả ngoài từ khóa.')
p('API /map chỉ chọn các trường cần cho bản đồ và dùng lean để trả dữ liệu gọn hơn. Giới hạn mặc định là 1.000, tối đa 2.000 quán. API /nearby sử dụng $near với GeoJSON, kiểm tra kinh độ từ −180 đến 180, vĩ độ từ −90 đến 90 và bán kính lớn hơn 0 đến 100 km; số kết quả tối đa 100.')
p('Đã có endpoint quán nổi bật, chi tiết theo ID và danh mục bộ lọc. Danh sách thông thường giới hạn tối đa 100 kết quả mỗi trang. Tuy nhiên API danh sách và chi tiết vẫn có thể trả nhiều review; cần tiếp tục tối ưu các trường trả về và phân trang review khi cần.')
h('3 3 Bài viết và hình ảnh')
p('Đã có tạo bài viết, lấy feed phân trang, xem chi tiết, thích hoặc bỏ thích, bình luận và xóa bài. Nội dung bài viết và bình luận phải là chuỗi không rỗng, tối đa 10.000 ký tự. Upload hỗ trợ tối đa 10 ảnh mỗi bài, giới hạn mỗi tệp 10 MB; URL ảnh được lưu sau khi upload lên Cloudinary.')
p('Nhánh trending đã dùng aggregation để đếm phần tử trong mảng likes, sau đó sắp xếp theo số lượt thích, thời gian tạo và ID. Danh sách yêu thích được lưu theo tài khoản. Các thao tác toggle hiện vẫn đọc dữ liệu rồi lưu lại, cần kiểm thử khi có nhiều yêu cầu đồng thời.')
h('3 4 Cấu hình vận hành')
p('Đã tắt header x-powered-by, giảm giới hạn JSON request xuống 1 MB và ngừng cấp CORS cho mọi origin. Hiện cho phép localhost, 127.0.0.1 và CLIENT_URL. Có route health, xử lý 404 và middleware lỗi chung; health hiện chỉ xác nhận server trả lời, chưa phản ánh trạng thái MongoDB.')
page('4 Tiến độ frontend và tích hợp')
h('4 1 Các luồng chức năng đã có mã triển khai')
p('Trang chủ giới thiệu sản phẩm và quán nổi bật. Trang tìm kiếm có thanh tìm, bộ lọc và phân trang. Trang chi tiết hiển thị thông tin quán, review, lưu yêu thích và mở bản đồ. Trang cộng đồng có nội dung bài viết và tương tác. Trang yêu thích và hồ sơ sử dụng dữ liệu tài khoản sau đăng nhập.')
p('AuthContext quản lý người dùng, token, hộp thoại đăng nhập và các thao tác lưu quán, lưu bài. Token và thông tin người dùng được lưu trong localStorage. Giao diện yêu thích có cập nhật trước khi API hoàn tất và hoàn tác khi có lỗi; cần kiểm tra việc đồng bộ trạng thái khi bấm nhanh hoặc hết phiên.')
h('4 2 Chuyển tìm kiếm sang backend')
p('useSearchRes hiện gọi API lấy danh mục bộ lọc và danh sách quán. Từ khóa, khu vực, loại quán, điểm, ảnh và trang được gửi thành query parameters. Frontend nhận total và pages từ backend thay cho tải toàn bộ JSON rồi lọc tại trình duyệt. Trang đã có trạng thái loading khi chờ kết quả.')
p('Từ khóa, khu vực và loại quán được đồng bộ lên URL. Các trạng thái còn lại như điểm tối thiểu, điều kiện ảnh, thứ tự và trang chưa được đồng bộ đầy đủ. Khi API lỗi, hook hiện xóa danh sách và ghi console; cần phân biệt lỗi kết nối với kết quả tìm kiếm rỗng trên giao diện.')
h('4 3 Bản đồ và chỉ đường')
p('MapPage hiện gọi API /map với limit 1.500. Khi mở từ chi tiết quán và quán mục tiêu chưa có trong tập này, trang gọi thêm API chi tiết để bổ sung. Hook bản đồ xử lý lọc, vị trí người dùng, bán kính, lựa chọn quán và yêu cầu chỉ đường từ Mapbox.')
p('Điểm cần chú ý là lọc bản đồ vẫn chạy trên tập dữ liệu đã tải. Vì vậy kết quả không đại diện cho toàn bộ cơ sở dữ liệu nếu quán không thuộc tập 1.500 ban đầu. Hướng hoàn thiện là truy vấn theo vùng bản đồ hoặc vị trí người dùng, đồng thời gửi các bộ lọc đến backend.')
h('4 4 Hiệu quả tối ưu dung lượng')
table(['Chỉ số build','Lần kiểm tra trước','Ngày 10 11 2026'],[
('JavaScript chính','70.343,73 KB','470,02 KB'),
('JavaScript chính sau gzip','29.939,78 KB','142,86 KB'),
('Mapbox JavaScript','1.839,26 KB','1.839,26 KB')],[6.3,5.1,5.2])
p('Dung lượng tệp JavaScript chính giảm khoảng 99,33%. Đây là số liệu đầu ra build, không phải phép đo thời gian tải trang hoặc tổng lưu lượng API. Mapbox vẫn tạo cảnh báo chunk lớn; có thể tiếp tục đánh giá tải theo trang và cache. Tìm kiếm gần đúng theo tên đã được gỡ và không thuộc bản hiện tại.')
page('5 Kết quả kiểm tra và các hạn chế')
h('5 1 Kiểm tra thực hiện ngày 10 tháng 11 năm 2026')
table(['Nội dung','Kết quả','Ý nghĩa'],[
('npm run build','Đạt','Frontend tạo được bản production; còn cảnh báo chunk Mapbox lớn.'),
('npm run lint','0 lỗi và 14 cảnh báo','Còn biến hoặc props chưa dùng, dependency hook và setState trong effect.'),
('node --check backend','17 file đạt','Xác nhận cú pháp JavaScript; chưa xác minh nghiệp vụ hoặc kết nối dịch vụ.'),
('Rà soát import JSON','Không còn trong frontend/src','Dữ liệu quán được lấy qua API; script nhập dữ liệu vẫn dùng JSON.'),
('Kiểm thử tích hợp','Chưa thực hiện trong đợt này','Chưa xác nhận các luồng với MongoDB, Cloudinary và Mapbox thực tế.')],[4.2,4.3,8.1])
h('5 2 Những điểm cần xử lý trước nghiệm thu')
p('Đầu vào và lỗi API: chưa có lớp validation thống nhất cho mọi endpoint. Một số tham số tìm kiếm giả định là chuỗi; ID sai định dạng ở một số API có thể trở thành lỗi 500. Cần chuẩn hóa phản hồi 400, 401, 403, 404, 409 và lỗi nội bộ, đồng thời hạn chế trả chi tiết lỗi kỹ thuật ra giao diện.')
p('Đăng nhập và phiên: cần thống nhất chính sách mật khẩu giữa controller, model và giao diện; kiểm tra giới hạn byte của bcrypt và bổ sung giới hạn tần suất đăng nhập. AuthContext vẫn có thể xóa phiên khi kiểm tra tài khoản gặp lỗi mạng; interceptor 401 cần đồng bộ rõ ràng với state React.')
p('Tính nhất quán: thao tác lưu bài cập nhật cả User và Post, nhưng chưa có transaction. Cần kiểm thử lỗi một phần và yêu cầu đồng thời để tránh mất cập nhật hoặc lệch bộ đếm. Việc xóa bài cần xem xét dọn tham chiếu yêu thích và tài nguyên ảnh không còn sử dụng.')
p('Dữ liệu và bản đồ: kiểm tra tọa độ thiếu, giá trị đánh giá, bản ghi trùng và nguồn ảnh. API /map mới kiểm tra sự tồn tại của một phần tọa độ; cần xác thực đầy đủ trước sử dụng. Chỉ mục text đã khai báo nhưng tìm kiếm hiện dùng regex; cần đánh giá hiệu quả theo dữ liệu thực tế.')
p('Trải nghiệm: kiểm tra bố cục hai cột trên điện thoại, lỗi ảnh, quyền vị trí bị từ chối, mạng chậm và trạng thái không có kết quả. Số liệu giới thiệu trên trang chủ đang khai báo cố định nên cần đối chiếu trước khi đưa vào báo cáo hoặc demo.')
page('6 Kế hoạch hoàn thiện và nội dung trình bày')
h('6 1 Thứ tự công việc đề xuất')
table(['Ưu tiên','Công việc','Điều kiện hoàn thành'],[
('1','Kiểm thử API và dữ liệu','Có kết quả kiểm thử xác thực, tìm kiếm, nearby, bài viết, yêu thích; không sửa dữ liệu thật ngoài phạm vi thử nghiệm.'),
('2','Chuẩn hóa backend','Validation thống nhất; mã lỗi đúng; xử lý đồng thời, lỗi upload và trạng thái kết nối rõ ràng.'),
('3','Hoàn thiện tích hợp','Chặn phản hồi tìm kiếm cũ ghi đè phản hồi mới; phân biệt lỗi và rỗng; giữ phiên khi lỗi mạng.'),
('4','Tối ưu bản đồ và giao diện','Truy vấn đúng phạm vi dữ liệu; kiểm tra mobile, quyền vị trí, ảnh lỗi và tải chậm.'),
('5','Chuẩn bị nghiệm thu','README cập nhật, cấu hình mẫu, tài khoản thử nghiệm, kịch bản demo và bằng chứng kiểm thử.')],[1.6,5.1,9.9])
h('6 2 Kịch bản demo dự kiến')
p('Bước 1: mở trang chủ và tìm một quán có trong dữ liệu. Bước 2: áp dụng đồng thời từ khóa, khu vực, loại quán và ảnh; kiểm tra phân trang. Bước 3: mở chi tiết và xem review. Bước 4: đăng nhập, lưu quán rồi kiểm tra tại trang yêu thích. Bước 5: mở bản đồ, cấp quyền vị trí và thử chỉ đường. Bước 6: tạo bài thử nghiệm kèm ảnh, thích, bình luận và kiểm tra quyền xóa.')
p('Bổ sung tình huống không thuận lợi: mật khẩu sai, ID không hợp lệ, không có kết quả, từ chối vị trí, tệp quá dung lượng và dịch vụ tạm mất kết nối. Chỉ công bố các luồng đạt sau khi ghi nhận kết quả thực tế.')
h('6 3 Nội dung tóm tắt để báo cáo miệng')
p('“Đến thời điểm hiện tại, đồ án YumPath đã triển khai các nhóm chức năng chính gồm tìm quán, xem đánh giá, bản đồ, yêu thích, tài khoản và cộng đồng. Backend được tổ chức theo mô hình routes, controllers, models và middleware, sử dụng MongoDB để lưu dữ liệu, Cloudinary cho ảnh và Mapbox cho bản đồ.”')
p('“Điểm tiến bộ rõ nhất là chuyển dữ liệu tìm kiếm và bản đồ sang API. Kích thước JavaScript chính giảm từ khoảng 70,3 MB xuống 470 KB. Đồng thời, một số logic backend đã được chỉnh sửa, gồm kết hợp bộ lọc, xếp hạng bài viết theo lượt thích, giới hạn truy vấn địa lý và cấu hình JWT.”')
p('“Build hiện thành công, 17 file backend qua kiểm tra cú pháp và lint còn 14 cảnh báo. Công việc tiếp theo tập trung vào kiểm thử tích hợp, chuẩn hóa lỗi API, xử lý đồng thời và hoàn thiện giao diện mobile. Tìm kiếm gần đúng đã được loại khỏi phạm vi hiện tại.”')
page('Phụ lục Các API và nguồn đối chiếu')
p('Các endpoint dưới đây được tổ chức theo tiền tố /api. Trạng thái “đã có” thể hiện mã triển khai tồn tại, không thay thế kết quả kiểm thử trực tiếp.')
table(['Nhóm','Endpoint chính'],[
('Xác thực','POST /auth/register; POST /auth/login; GET /auth/me'),
('Hồ sơ','PUT /users/profile; GET /users/favorites'),
('Yêu thích','POST /users/favorites/restaurant/:id; POST /users/favorites/post/:id'),
('Quán ăn','GET /restaurants; GET /restaurants/featured; GET /restaurants/:id'),
('Bản đồ và bộ lọc','GET /restaurants/map; GET /restaurants/nearby; GET /restaurants/meta/filters'),
('Bài viết','GET và POST /posts; GET và DELETE /posts/:id'),
('Tương tác','POST /posts/:id/like; POST /posts/:id/comment'),
('Theo dõi server','GET /health')],[4.2,12.4])
h('Tệp mã nguồn phục vụ đối chiếu')
for t in ['backend/server.js và backend/config/db.js — khởi tạo server, CORS, giới hạn request, kết nối và chỉ mục.', 'backend/controllers và backend/routes — triển khai các nhóm API và phân quyền.', 'backend/models/User.js, Restaurant.js, Post.js — cấu trúc dữ liệu và quan hệ.', 'backend/middlewares và backend/config/cloudinary.js — xác thực và upload ảnh.', 'backend/scripts/importData.js — chuyển đổi và nạp dữ liệu JSON.', 'frontend/src/hooks/useSearchRes.js và frontend/src/pages/MapPage.jsx — tích hợp tìm kiếm và bản đồ với API.', 'frontend/src/context/AuthContext.jsx và frontend/src/services/api.js — trạng thái tài khoản và HTTP client.', 'frontend/src/routes/AppRoutes.jsx — danh sách các trang; frontend/src/constants/statsTrustBar.js — số liệu giới thiệu cố định.']:p(t)
h('Phạm vi xác nhận kết quả')
p('Số liệu build và lint được kiểm tra lại ngày 10 tháng 11 năm 2026. Số liệu dung lượng trước tối ưu được ghi nhận trong đợt làm việc trước. Các hạng mục chưa có kiểm thử tích hợp được giữ ở trạng thái cần xác minh; không đưa ra tỷ lệ hoàn thành, thời hạn cam kết hay kết luận triển khai production khi chưa có bằng chứng.')
D.core_properties.title='Báo cáo tiến độ đồ án YumPath';D.core_properties.subject='Tiến độ triển khai và kế hoạch hoàn thiện IE104';D.core_properties.author=''
D.save('reports/Bao_cao_tien_do_YumPath_2026-11-10.docx')
print('Saved report')
