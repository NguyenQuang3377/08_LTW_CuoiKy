# ExamHub

Ứng dụng thi trắc nghiệm React/Vite với API Express và MongoDB.

## Chạy cục bộ

1. Cài Node.js và khởi động MongoDB local.
2. Tạo `.env` từ `.env.example`, đặt một `JWT_SECRET` ngẫu nhiên dài tối thiểu 32 ký tự và kiểm tra `MONGO_URI`.
3. Chạy `npm run owner:key` để tạo `OWNER_ACCESS_KEY` ngẫu nhiên trong `.env`. Nếu khóa bị lộ, chạy `npm run owner:key -- --rotate`. Khóa không được in ra terminal, đặt trong URL hoặc đưa vào mã frontend.
4. Cài dependencies, cập nhật chỉ mục tài khoản và chạy đồng thời API + frontend bằng một terminal:

   ```bash
   npm ci
   npm run migrate:user-indexes
   npm run dev
   ```

   Không cần chạy `npm run server` riêng. Nếu chỉ cần chạy frontend, dùng `npm run dev:web`; nếu chỉ cần chạy API, dùng `npm run server`.

5. Kiểm tra API/DB tại `http://localhost:5000/api/health`.
6. Để nạp 200 câu Triết học và 5 đề, chạy `npm run seed:philosophy -- "đường-dẫn-tới-file.xlsx"`.
7. Để nạp 200 câu Toán cao cấp và 5 đề, chạy `npm run seed:math -- "C:\Users\Hp\Downloads\200_cau_trac_nghiem_toan_cao_cap.xlsx"`. Cả hai lệnh seed có thể chạy lại mà không tạo dữ liệu trùng.
8. Học sinh và giáo viên có thể tự đăng ký bằng tên tài khoản (ít nhất 8 ký tự) và mật khẩu (ít nhất 8 ký tự, có số và ký tự đặc biệt); không cần email. Vai trò quản trị không thể tự đăng ký.

Đăng nhập thông thường không hiển thị hoặc gửi khóa admin. Chủ sở hữu vào trang riêng `/owner-access` và chỉ cần nhập khóa từ biến môi trường; trang này không có liên kết trong giao diện công khai. API kiểm tra khóa rồi ký JWT admin ngắn hạn, đồng thời từ chối các JWT admin không có claim owner. Khóa không được nhúng vào frontend; URL riêng chỉ là phân tách giao diện, không thay thế xác thực phía API.

Trang admin `/admin/exams` nhóm đề thi theo môn học; hệ thống không phân loại theo lớp.

## Import đề thi từ trang quản trị

Trong trang admin, mở **Đề thi theo môn** và chọn **Import đề từ Excel**. Chọn môn học, nhập tên/mã đề, thời lượng, lịch thi và file `.xlsx` (tối đa 10 MB). Mỗi file tạo một đề thi; tất cả câu hỏi đọc được từ file sẽ được gắn với môn đã chọn.

File cần có sheet `Câu hỏi` và dùng một trong hai định dạng tiêu đề đang dùng trong các file seed:

- Triết học: `STT`, `Chương`, `Chủ đề`, `Câu hỏi`, `A`, `B`, `C`, `D`, `Đáp án`, `Giải thích`.
- Toán: `STT`, `Chủ đề`, `Câu hỏi`, `A`, `B`, `C`, `D`, `Đáp án đúng`, `Bạn chọn (A/B/C/D)`, `Kết quả`, `Giải thích`.

Đáp án đúng ghi bằng chữ cái `A`, `B`, `C`, `D`; có thể nhập nhiều đáp án, phân tách bằng dấu phẩy, chấm phẩy, dấu gạch chéo hoặc khoảng trắng.

## Triển khai Render + MongoDB Atlas

`render.yaml` định nghĩa một API Node service và một static frontend. Workspace cần được đẩy lên một GitHub repository **private** trước khi tạo Blueprint trên Render. Không commit `.env`, MongoDB URI hay secrets.

1. Tạo MongoDB Atlas database và cấu hình network access chỉ cho phép các nguồn cần thiết. Đặt connection string trong biến `MONGO_URI` của Render API service.
2. Trong Render, tạo Blueprint từ private repository này và đặt các biến:
   - API: `MONGO_URI`, `JWT_SECRET` (chuỗi ngẫu nhiên ít nhất 32 ký tự), `OWNER_ACCESS_KEY` (khóa ngẫu nhiên ít nhất 32 ký tự), `CORS_ORIGIN` (origin frontend, ví dụ `https://examhub-web.onrender.com`, không thêm dấu `/` cuối).
   - Frontend: `VITE_API_URL` (URL đầy đủ của API, ví dụ `https://examhub-api.onrender.com`).
3. Sau khi nhập `VITE_API_URL`, deploy lại frontend vì Vite nhúng biến này trong lúc build.
4. Trước khi mở đăng ký trên database đã có dữ liệu, chạy `npm run migrate:user-indexes` với `MONGO_URI` trỏ tới Atlas. Kiểm tra `https://<api-host>/api/health`, sau đó nạp dữ liệu câu hỏi/đề. Chỉ chạy seed một lần trên database đích.
5. Học sinh và giáo viên tự đăng ký trên trang web. Không sử dụng tài khoản/mật khẩu demo.

Các tên miền ví dụ có thể khác nếu Render cấp hostname khác. Cập nhật `CORS_ORIGIN` đúng với frontend thực tế. API production sẽ không khởi động nếu `JWT_SECRET` hoặc `OWNER_ACCESS_KEY` thiếu hay ngắn hơn 32 ký tự; đáp án chỉ được trả về sau thời điểm kết thúc kỳ thi.
