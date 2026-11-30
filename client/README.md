# ExamHub

Ứng dụng thi trắc nghiệm React/Vite với API Express và MongoDB. Mã nguồn được chia thành `client/` (frontend) và `server/` (backend).

## Chạy cục bộ

1. Cài Node.js và khởi động MongoDB local.
2. Tạo `server/.env` từ `server/.env.example`, đặt một `JWT_SECRET` ngẫu nhiên dài tối thiểu 32 ký tự và kiểm tra `MONGO_URI`.
3. Mở terminal tại `server/`, chạy `npm ci`, rồi chạy `npm run owner:key` để tạo `OWNER_ACCESS_KEY` ngẫu nhiên trong `server/.env`. Nếu khóa bị lộ, chạy `npm run owner:key -- --rotate`. Khóa không được in ra terminal, đặt trong URL hoặc đưa vào mã frontend.
4. Chạy `npm run migrate:user-indexes` từ `server/`, sau đó khởi động API bằng `npm run server`.
5. Mở terminal khác tại `client/`, chạy `npm ci` và `npm run dev` để khởi động frontend.
6. Kiểm tra API/DB tại `http://localhost:5000/api/health`.
7. Để nạp 200 câu Triết học và 5 đề, chạy từ `server/`: `npm run seed:philosophy -- "đường-dẫn-tới-file.xlsx"`.
8. Để nạp 200 câu Toán cao cấp và 5 đề, chạy từ `server/`: `npm run seed:math -- "C:\Users\Hp\Downloads\200_cau_trac_nghiem_toan_cao_cap.xlsx"`. Cả hai lệnh seed có thể chạy lại mà không tạo dữ liệu trùng.
9. Học sinh và giáo viên có thể tự đăng ký bằng tên tài khoản (ít nhất 8 ký tự) và mật khẩu (ít nhất 8 ký tự, có số và ký tự đặc biệt). Vai trò quản trị không thể tự đăng ký.

Đăng nhập thông thường không hiển thị hoặc gửi khóa admin. Chủ sở hữu vào trang riêng `/owner-access` và chỉ cần nhập khóa từ biến môi trường; trang này không có liên kết trong giao diện công khai. API kiểm tra khóa rồi ký JWT admin ngắn hạn, đồng thời từ chối các JWT admin không có claim owner. Khóa không được nhúng vào frontend; URL riêng chỉ là phân tách giao diện, không thay thế xác thực phía API.

Trang admin `/admin/exams` nhóm đề thi theo môn học; hệ thống không phân loại theo lớp.

## Nhập câu hỏi vào ngân hàng

Trong trang giảng viên, mở **Ngân hàng câu hỏi**, chọn môn học rồi nhập file CSV hoặc Excel. Câu hỏi được thêm vào ngân hàng; giảng viên tạo đề riêng từ ngân hàng này.

CSV cần có các cột `Câu hỏi`, `A`, `B`, `C`, `D`, `Đáp án đúng`; có thể thêm `Độ khó`, `Loại`, `Giải thích`.

Excel `.xlsx` cần có sheet `Câu hỏi` và dùng một trong hai định dạng tiêu đề đang dùng trong các file seed:

- Triết học: `STT`, `Chương`, `Chủ đề`, `Câu hỏi`, `A`, `B`, `C`, `D`, `Đáp án`, `Giải thích`.
- Toán: `STT`, `Chủ đề`, `Câu hỏi`, `A`, `B`, `C`, `D`, `Đáp án đúng`, `Bạn chọn (A/B/C/D)`, `Kết quả`, `Giải thích`.

Đáp án đúng ghi bằng chữ cái `A`, `B`, `C`, `D`; có thể nhập nhiều đáp án, phân tách bằng dấu phẩy, chấm phẩy, dấu gạch chéo hoặc khoảng trắng.

## Ngân hàng câu hỏi và phòng thi

- Giáo viên lọc ngân hàng câu hỏi theo môn, độ khó hoặc nội dung; có thể nhập file CSV UTF-8 hoặc Excel `.xlsx` sau khi chọn môn học. CSV cần có các cột `Câu hỏi`, `A`, `B`, `C`, `D`, `Đáp án đúng`; có thể thêm `Độ khó`, `Loại`, `Giải thích`. Excel cần có sheet `Câu hỏi` theo một trong các mẫu bên dưới. Đáp án dùng chữ cái A-D, độ khó dùng `easy`/`medium`/`hard` hoặc Dễ/Trung bình/Khó.
- Học sinh hoặc giảng viên chọn đúng vai trò khi đăng nhập; học sinh có thể vào đề đang mở bằng mã đề.
- Trong phòng thi, thứ tự câu hỏi và đáp án được xáo trộn theo từng lượt thi; lựa chọn và câu cần xem lại được lưu ở trình duyệt để khôi phục khi tải lại trang.
- Bảng điểm giáo viên được phân trang và cho sắp xếp theo điểm hoặc thời gian nộp; số liệu tổng hợp được tính trên máy chủ.

## Triển khai Render + MongoDB Atlas

`server/render.yaml` định nghĩa một API Node service và một static frontend. Chọn file cấu hình Blueprint `server/render.yaml` khi kết nối repository trên Render. Workspace cần được đẩy lên một GitHub repository **private** trước khi tạo Blueprint. Không commit `.env`, MongoDB URI hay secrets.

1. Tạo MongoDB Atlas database và cấu hình network access chỉ cho phép các nguồn cần thiết. Đặt connection string trong biến `MONGO_URI` của Render API service.
2. Trong Render, tạo Blueprint từ private repository này và đặt các biến:
   - API: `MONGO_URI`, `JWT_SECRET` (chuỗi ngẫu nhiên ít nhất 32 ký tự), `OWNER_ACCESS_KEY` (khóa ngẫu nhiên ít nhất 32 ký tự), `CORS_ORIGIN` (origin frontend, ví dụ `https://examhub-web.onrender.com`, không thêm dấu `/` cuối).
   - Frontend: `VITE_API_URL` (URL đầy đủ của API, ví dụ `https://examhub-api.onrender.com`).
3. Sau khi nhập `VITE_API_URL`, deploy lại frontend vì Vite nhúng biến này trong lúc build.
4. Trước khi mở đăng ký trên database đã có dữ liệu, chạy `npm run migrate:user-indexes` từ `server/` với `MONGO_URI` trỏ tới Atlas. Kiểm tra `https://<api-host>/api/health`, sau đó nạp dữ liệu câu hỏi/đề. Chỉ chạy seed một lần trên database đích.
5. Học sinh và giáo viên tự đăng ký trên trang web. Không sử dụng tài khoản/mật khẩu demo.

Các tên miền ví dụ có thể khác nếu Render cấp hostname khác. Cập nhật `CORS_ORIGIN` đúng với frontend thực tế. API production sẽ không khởi động nếu `JWT_SECRET` hoặc `OWNER_ACCESS_KEY` thiếu hay ngắn hơn 32 ký tự; đáp án chỉ được trả về sau thời điểm kết thúc kỳ thi.
