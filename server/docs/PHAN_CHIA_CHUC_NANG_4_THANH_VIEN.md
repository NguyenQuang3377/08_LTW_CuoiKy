# Phân chia chức năng và giao diện cho nhóm 4 thành viên

Tài liệu phân chia công việc theo bốn nhóm chức năng chính của ExamHub. Tên “Thành viên 1–4” là vị trí phân công; nhóm có thể thay bằng tên thực tế.

## Thành viên 1 — Xác thực và phân quyền

**Chức năng**

- Đăng nhập và đăng ký tài khoản học sinh/giáo viên.
- Đăng nhập chủ sở hữu dành cho quản trị viên.
- Ghi nhớ tên tài khoản và kiểm tra dữ liệu biểu mẫu.
- Lưu trạng thái đăng nhập, phân quyền và điều hướng theo vai trò.
- Bảo vệ các trang cần đăng nhập.

**Giao diện**

- Trang đăng nhập/đăng ký.
- Trang truy cập chủ sở hữu `/owner-access`.
- Luồng điều hướng sau đăng nhập đến trang theo vai trò.

**Routes:** `/login`, `/owner-access`, `/`

**File chính:** `src/pages/AuthPage.jsx`, `src/App.jsx`, `src/context/`, `src/components/ProtectedRoute.jsx`; API liên quan: `api/routes/authRoutes.js`, `api/middleware/auth.js`, `api/config/env.js`.

**Độ khó: Khó (4/5).** Cần phối hợp frontend và backend, xử lý token, xác thực vai trò và bảo vệ đường dẫn. Lỗi ở phần này có thể ảnh hưởng quyền truy cập toàn hệ thống.

## Thành viên 2 — Chức năng dành cho học sinh

**Chức năng**

- Xem dashboard, kỳ thi đang mở và thống kê cá nhân.
- Tìm kiếm, xem danh sách kỳ thi.
- Bắt đầu và làm bài thi; chọn đáp án, chuyển câu, lưu nháp.
- Theo dõi thời gian, nộp bài thủ công hoặc tự động khi hết giờ.
- Xem kết quả, lịch sử thi, biểu đồ điểm và đáp án khi được công bố.

**Giao diện**

- Dashboard học sinh.
- Danh sách kỳ thi.
- Phòng thi và trang kết quả.
- Lịch sử thi và phần xem đáp án/giải thích.

**Routes:** `/student`, `/student/exams`, `/student/exam/:id`, `/student/history`

**File chính:** `src/pages/StudentPages.jsx`, `src/components/ExamCard.jsx`, `src/function/hooks/`, `src/function/reducers/examReducer.js`; API liên quan: `api/routes/examRoutes.js`, `api/routes/submissionRoutes.js`.

**Độ khó: Khó (5/5).** Luồng làm bài có nhiều trạng thái và tình huống biên như hết giờ, lưu nháp, gửi bài, chống gửi lặp và chỉ công bố đáp án đúng thời điểm.

## Thành viên 3 — Chức năng dành cho giáo viên

**Chức năng**

- Xem dashboard giảng dạy và thống kê kết quả.
- Tạo, xem, sửa và xóa câu hỏi.
- Tạo và quản lý đề thi, chọn câu hỏi, môn học và lịch thi.
- Xem kết quả, số lượt thi và thống kê của đề.

**Giao diện**

- Dashboard giáo viên.
- Trang quản lý câu hỏi.
- Trang quản lý đề thi.
- Trang kết quả.

**Routes:** `/teacher`, `/teacher/questions`, `/teacher/exams`, `/teacher/results`

**File chính:** `src/pages/TeacherPages.jsx`; API liên quan: `api/routes/questionRoutes.js`, `api/routes/examRoutes.js`, `api/models/Question.js`, `api/models/Exam.js`.

**Độ khó: Khó (4/5).** Cần đảm bảo câu hỏi, môn học và đề thi liên kết đúng; thao tác sửa/xóa và thống kê phải nhất quán với dữ liệu bài nộp.

## Thành viên 4 — Chức năng dành cho quản trị viên

**Chức năng**

- Xem tổng quan hệ thống.
- Quản lý tài khoản người dùng.
- Quản lý môn học.
- Xem danh mục đề thi theo môn và nhập đề từ Excel.
- Xem thùng rác, khôi phục hoặc xóa dữ liệu theo quyền được cấp.

**Giao diện**

- Dashboard quản trị.
- Trang quản lý người dùng.
- Trang quản lý môn học.
- Trang đề thi theo môn.
- Trang thùng rác.

**Routes:** `/admin`, `/admin/users`, `/admin/subjects`, `/admin/exams`, `/admin/trash`

**File chính:** `src/pages/AdminPages.jsx`; API liên quan: `api/routes/userRoutes.js`, `api/routes/subjectRoutes.js`, `api/routes/trashRoutes.js`, cùng các model tương ứng.

**Độ khó: Khó (4/5).** Các thao tác quản trị tác động đến dữ liệu dùng chung; cần xử lý phân quyền, quan hệ dữ liệu và các trường hợp khôi phục/xóa an toàn.

## Quy ước phối hợp

- Dùng `apiRequest` và các API hiện có; không để giao diện tự truy cập MongoDB.
- Thống nhất cấu trúc dữ liệu và quyền truy cập giữa giao diện, API và model.
- Không đưa thông tin bí mật từ `.env` vào tài liệu, mã frontend hoặc Git.
- Trước khi ghép nhánh, kiểm tra các luồng theo vai trò và chạy `npm run lint`, `npm run build`.

## Tóm tắt độ khó

| Thành viên | Phần phụ trách | Độ khó |
|---|---|---:|
| 1 | Xác thực và phân quyền | 4/5 — Khó |
| 2 | Học sinh, làm bài và lịch sử | 5/5 — Rất khó |
| 3 | Giáo viên, câu hỏi và đề thi | 4/5 — Khó |
| 4 | Quản trị viên | 4/5 — Khó |

Mức độ trên là ước lượng tương đối theo phạm vi chức năng và độ phức tạp kỹ thuật, không phải đánh giá năng lực cá nhân.
