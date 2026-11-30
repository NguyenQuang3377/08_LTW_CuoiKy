# Phân công nhóm và luồng liên kết - ExamHub

Tài liệu này dùng để phân chia công việc cho **nhóm 4 người**. Mỗi thành viên phụ trách một nhóm tính năng nhưng các phần phải cùng sử dụng dữ liệu MongoDB, JWT và các API của hệ thống.

## 1. Kiến trúc tổng thể

```text
Đăng nhập và phân quyền
        |
        v
Quản lý môn học và tài khoản
        |
        v
Quản lý câu hỏi và đề thi
        |
        v
Học sinh làm bài và nộp bài
        |
        v
Lịch sử thi, đáp án và thống kê
```

Ba lớp chính:

```text
React/Vite :5173
      |
      | /api
      v
Express API :5000
      |
      v
MongoDB :27017/database dsach
```

Các file quan trọng:

- Giao diện React: `src/pages`, `src/components`
- Gọi API: `src/function/api/apiClient.js`
- Route Express: `api/routes`
- Logic xác thực: `api/middleware/auth.js`
- Mô hình MongoDB: `api/models`
- Cấu hình kết nối: `.env`

---

# Thành viên 1 - Xác thực và phân quyền

## Trách nhiệm chính

- Đăng ký tài khoản học sinh và giáo viên
- Đăng nhập tài khoản
- Đăng nhập khóa chủ sở hữu cho quản trị viên
- Tạo và kiểm tra JWT
- Ghi nhớ tên tài khoản
- Phân quyền theo vai trò
- Bảo vệ route ở frontend và endpoint ở backend
- Đăng xuất

## Các vai trò

| Vai trò | Quyền chính |
|---|---|
| `student` | Xem đề, làm bài, xem lịch sử và kết quả |
| `teacher` | Quản lý câu hỏi, quản lý đề thi, xem thống kê |
| `admin` | Quản lý môn học, tài khoản và xem toàn bộ đề thi |

## File phụ trách

- `src/pages/AuthPage.jsx`
- `src/context/AuthContext.jsx`
- `src/context/AuthProvider.jsx`
- `src/components/ProtectedRoute.jsx`
- `src/App.jsx`
- `api/routes/authRoutes.js`
- `api/middleware/auth.js`
- `api/config/env.js`

## API liên quan

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/owner-login
```

## Luồng đăng nhập

```text
Người dùng nhập tài khoản và mật khẩu
          |
          v
Frontend gửi POST /api/auth/login
          |
          v
API tìm tài khoản trong MongoDB
          |
          v
bcrypt so sánh mật khẩu
          |
          v
API tạo JWT
          |
          v
Frontend lưu token và thông tin người dùng
          |
          v
Chuyển đến /student, /teacher hoặc /admin
```

## Quy tắc liên kết

- Thành viên 2 lấy vai trò người dùng để hiển thị tài khoản.
- Thành viên 3 chỉ cho phép giáo viên hoặc quản trị viên tạo câu hỏi và đề thi.
- Thành viên 4 lấy `studentId` và role từ JWT để lưu bài thi.
- Tất cả API dữ liệu phải kiểm tra JWT và vai trò.

---

# Thành viên 2 - Quản lý môn học và tài khoản

## Trách nhiệm chính

- Thêm, sửa, xóa môn học
- Tìm kiếm môn học
- Phân trang môn học
- Quản lý tài khoản học sinh và giáo viên
- Khóa hoặc mở khóa tài khoản
- Hiển thị thống kê tài khoản
- Giao diện trang quản trị
- Nhóm đề thi theo môn học

## File phụ trách

- `src/pages/AdminPages.jsx`
- `api/routes/subjectRoutes.js`
- `api/routes/authRoutes.js`
- `api/models/Subject.js`
- `api/models/User.js`
- `src/components/Sidebar.jsx`

## API đã có

```text
GET    /api/subjects
POST   /api/subjects
PUT    /api/subjects/:id
DELETE /api/subjects/:id

GET /api/exams
GET /api/subjects?page=1&limit=10
```

## API cần bổ sung

```text
GET    /api/users
PUT    /api/users/:id/status
DELETE /api/users/:id
GET    /api/users/summary
```

## Luồng quản lý môn học

```text
Quản trị viên nhập mã môn và tên môn
          |
          v
POST /api/subjects
          |
          v
API chuẩn hóa dữ liệu
          |
          v
Lưu Subject trong MongoDB
          |
          v
Giáo viên chọn môn khi tạo câu hỏi hoặc đề thi
```

## Quy tắc xóa môn

- Không cho xóa khi môn còn câu hỏi.
- Không cho xóa khi môn còn đề thi.
- Chỉ cho xóa khi môn chưa được sử dụng.

## Quy tắc liên kết

- Thành viên 3 bắt buộc chọn `subjectId` khi tạo câu hỏi hoặc đề thi.
- Thành viên 4 hiển thị tên môn bằng quan hệ `Exam.subjectId`.
- Thành viên 1 cung cấp danh sách vai trò cho tài khoản.
- Admin xem đề thi được nhóm theo môn học.

---

# Thành viên 3 - Câu hỏi và đề thi

## Trách nhiệm chính

- Thêm, sửa, xóa câu hỏi
- Tìm kiếm, lọc và phân trang câu hỏi
- Chọn môn học cho câu hỏi
- Chọn độ khó
- Chọn loại một đáp án hoặc nhiều đáp án
- Nhập đáp án và giải thích
- Tạo đề thi
- Chọn câu hỏi cho đề thi
- Thiết lập thời gian mở và đóng
- Thiết lập thời lượng làm bài
- Thiết lập số lượt thi tối đa
- Thiết lập đảo thứ tự câu hỏi
- Hiển thị thống kê kết quả đề thi

## File phụ trách

- `src/pages/TeacherPages.jsx`
- `api/routes/questionRoutes.js`
- `api/routes/examRoutes.js`
- `api/models/Question.js`
- `api/models/Exam.js`
- `src/components/ExamCard.jsx`

## API liên quan

```text
GET    /api/questions
POST   /api/questions
PUT    /api/questions/:id
DELETE /api/questions/:id

GET /api/exams
POST /api/exams
GET /api/exams/active
GET /api/exams/:id/analytics
```

## Luồng tạo câu hỏi

```text
Giáo viên chọn môn học
          |
          v
Nhập nội dung, đáp án, đáp án đúng
          |
          v
POST /api/questions
          |
          v
Lưu Question vào MongoDB
          |
          v
Câu hỏi được dùng để tạo đề thi
```

## Luồng tạo đề thi

```text
Giáo viên chọn môn học
          |
          v
Chọn danh sách câu hỏi
          |
          v
Nhập tên đề, mã đề, thời gian và thời lượng
          |
          v
POST /api/exams
          |
          v
Lưu Exam và danh sách Question ID
          |
          v
Đề thi xuất hiện trong danh sách đang mở
```

## Dữ liệu đề thi

| Trường | Ý nghĩa |
|---|---|
| `title` | Tên đề thi |
| `examCode` | Mã đề |
| `subjectId` | Môn học |
| `questions` | Danh sách ID câu hỏi |
| `durationMinutes` | Thời lượng làm bài |
| `startTime` | Thời gian bắt đầu |
| `endTime` | Thời gian kết thúc |
| `maxAttempts` | Số lượt thi tối đa |
| `isShuffled` | Có đảo câu hỏi không |

## Quy tắc liên kết

- Môn học lấy dữ liệu từ Thành viên 2.
- API question và exam kiểm tra role của Thành viên 1.
- Thành viên 4 lấy câu hỏi của đề để hiển thị.
- Thành viên 4 gửi kết quả bài thi về server.
- Thành viên 3 dùng `Submission` để tính thống kê.

---

# Thành viên 4 - Phòng thi, bài nộp và kết quả

## Trách nhiệm chính

- Dashboard học sinh
- Danh sách đề thi đang mở
- Tìm kiếm đề thi
- Kiểm tra thời gian thi
- Bắt đầu lượt thi
- Hiển thị câu hỏi
- Điều hướng câu hỏi
- Chọn và lưu đáp án
- Lưu nháp trên trình duyệt
- Đếm ngược thời gian
- Tự nộp bài khi hết giờ
- Đếm số lần chuyển tab
- Nộp bài thủ công
- Chấm điểm
- Lưu kết quả
- Xem lịch sử thi
- Xem biểu đồ điểm
- Xem đáp án và giải thích sau khi kết thúc đề

## File phụ trách

- `src/pages/StudentPages.jsx`
- `api/routes/submissionRoutes.js`
- `api/routes/examRoutes.js`
- `api/models/Submission.js`
- `src/function/hooks/useActiveExams.js`
- `src/function/hooks/useTimer.js`
- `src/function/reducers/examReducer.js`
- `src/function/utils/formatTime.js`

## API liên quan

```text
GET  /api/exams/active
POST /api/exams/:id/start
POST /api/exams/:id/submit
GET  /api/submissions/mine
GET  /api/submissions/:id/review
GET  /api/exams/:id/analytics
```

## Luồng bắt đầu bài thi

```text
Học sinh chọn đề thi
          |
          v
POST /api/exams/:id/start
          |
          v
Kiểm tra đã đến giờ thi chưa
          |
          v
Kiểm tra đề đã kết thúc chưa
          |
          v
Kiểm tra số lượt thi
          |
          v
Tạo Submission trạng thái in_progress
          |
          v
Trả câu hỏi theo thứ tự đề thi
```

## Luồng nộp bài

```text
Học sinh chọn đáp án
          |
          v
Nhấn nộp bài hoặc hết giờ
          |
          v
POST /api/exams/:id/submit
          |
          v
Server kiểm tra thời gian
          |
          v
Server so đáp án với đáp án đúng
          |
          v
Tính điểm trên thang 10
          |
          v
Lưu Submission trạng thái submitted
          |
          v
Trả kết quả về frontend
```

## Quy tắc liên kết

- Thành viên 1 xác thực JWT và role `student`.
- Thành viên 3 cung cấp đề thi và câu hỏi.
- Thành viên 2 cung cấp môn học hiển thị trên đề thi.
- `Submission.studentId` phải trỏ đến tài khoản học sinh.
- `Submission.examId` phải trỏ đến đề thi.
- Thành viên 3 lấy dữ liệu `Submission` để thống kê.

---

# Mô hình dữ liệu MongoDB

## User

Lưu tài khoản và vai trò.

```text
User
- username
- password
- role
- email
```

## Subject

Lưu danh mục môn học.

```text
Subject
- subjectCode
- subjectName
- description
```

## Question

Lưu câu hỏi.

```text
Question
- subjectId
- content
- options
- correctAnswers
- difficulty
- type
- explanation
```

## Exam

Lưu đề thi.

```text
Exam
- subjectId
- title
- examCode
- questions
- durationMinutes
- startTime
- endTime
- maxAttempts
- isShuffled
```

## Submission

Lưu lượt làm bài của học sinh.

```text
Submission
- examId
- studentId
- questionOrder
- answers
- score
- totalCorrect
- startedAt
- submittedAt
- isAutoSubmitted
- status
```

Quan hệ:

```text
Subject 1 ─── N Question
Subject 1 ─── N Exam
Exam    1 ─── N Submission
User    1 ─── N Submission
Exam    N ─── N Question
```

---

# Luồng liên kết của cả hệ thống

```text
Thành viên 1: tạo tài khoản và đăng nhập
        |
        v
Thành viên 2: tạo môn học
        |
        v
Thành viên 3: tạo câu hỏi thuộc môn
        |
        v
Thành viên 3: tạo đề thi từ câu hỏi
        |
        v
Thành viên 4: học sinh vào đề và làm bài
        |
        v
Thành viên 4: nộp bài và lưu Submission
        |
        v
Thành viên 4: học sinh xem lịch sử và đáp án
        |
        v
Thành viên 3: giáo viên xem điểm và thống kê
        |
        v
Thành viên 2: quản trị viên xem tổng quan hệ thống
```

Luồng demo hoàn chỉnh nên là:

1. Quản trị viên tạo môn học.
2. Giáo viên đăng nhập và tạo câu hỏi.
3. Giáo viên tạo đề thi bằng câu hỏi đã tạo.
4. Học sinh đăng nhập và xem đề đang mở.
5. Học sinh bắt đầu làm bài.
6. Học sinh nộp bài.
7. Học sinh xem điểm và lịch sử.
8. Sau thời gian kết thúc đề, học sinh xem đáp án và giải thích.
9. Giáo viên xem số lượt thi và điểm trung bình.
10. Quản trị viên xem danh sách môn học và đề thi theo môn.

---

# Quy ước làm việc cho nhóm

## Quy tắc chung

- Không thay đổi trực tiếp `.env`.
- Không ghi JWT secret hoặc khóa quản trị vào frontend.
- Không hard-code dữ liệu MongoDB trong React.
- Mọi request bảo vệ dữ liệu đều dùng `apiRequest`.
- Mỗi endpoint đều kiểm tra role bằng middleware `auth`.
- Không trả `correctAnswers` cho học sinh khi đang thi.
- Chỉ cho xem đáp án sau thời gian kết thúc đề.
- Không lưu mật khẩu dạng plain text.
- Không commit dữ liệu nhạy cảm.

## Quy tắc chia nhánh Git

```text
main
feature/auth-permission
feature/admin-subject-user
feature/question-exam
feature/student-result
```

Trước khi merge:

1. Chạy `npm run build`.
2. Chạy `npm run lint`.
3. Kiểm tra API bằng `/api/health`.
4. Kiểm tra luồng liên quan bằng tài khoản từng role.
5. Không commit thay đổi chưa liên quan.

---

# Phần cần hoàn thiện để dự án thực sự liên kết

Hiện tại một số màn hình vẫn chưa lấy dữ liệu thật từ MongoDB hoặc chưa hoàn thành luồng CRUD:

1. **Bảng điều khiển giáo viên đang sử dụng số liệu cố định.**
   - Các giá trị câu hỏi, đề thi, sinh viên tham gia và điểm trung bình chưa được tính từ MongoDB.
   - Danh sách thí sinh vừa nộp bài và biểu đồ phổ điểm chỉ là dữ liệu minh họa.

2. **Danh sách tài khoản admin đang lưu bằng `useState`.**
   - Tài khoản hiển thị trong trang quản trị chưa được lưu trong MongoDB.
   - Chức năng khóa/mở khóa chỉ thay đổi trạng thái trong state, không lưu được sau khi tải lại trang.

3. **Chưa có giao diện quản lý đề thi dành cho giáo viên.**
   - Giáo viên chưa thể tự tạo đề thi từ giao diện.
   - Chưa có giao diện sửa, xóa hoặc đặt lịch mở/đóng đề thi.

4. **Chưa có API quản lý tài khoản cho admin.**
   - Chưa có API liệt kê tài khoản.
   - Chưa có API khóa/mở khóa tài khoản.
   - Chưa có API thêm hoặc xóa tài khoản.
   - Các chức năng quản lý người dùng cần đọc và cập nhật collection `User`.

5. **Chưa có giao diện quản lý và sửa/xóa câu hỏi đầy đủ.**
   - Giao diện ngân hàng câu hỏi hiện có thể thêm câu hỏi.
   - Giao diện chưa hỗ trợ sửa hoặc xóa câu hỏi.
   - Dữ liệu câu hỏi có thể thiếu các trường trả lời, môn học và giải thích tùy theo form hiện tại.

6. **Dashboard học sinh còn một số chỉ số hiển thị rỗng.**
   - `Bài đã hoàn thành`, `Điểm trung bình` và `Tổng thời gian thi` chưa được tính từ `Submission`.
   - Cần bổ sung API thống kê lịch sử của từng học sinh.

## Nội dung ưu tiên triển khai

Theo thứ tự liên kết dữ liệu, dự án cần hoàn thiện:

1. Thành viên 1 hoàn thiện xác thực và bảo vệ API theo role.
2. Thành viên 2 bổ sung API tài khoản và hoàn thiện quản lý môn học.
3. Thành viên 3 bổ sung giao diện tạo, sửa, xóa đề thi.
4. Thành viên 3 hoàn thiện CRUD câu hỏi và cho phép chọn môn học.
5. Thành viên 4 lấy số liệu dashboard và lịch sử từ `Submission`.
6. Thành viên 3 thay biểu đồ giáo viên bằng dữ liệu điểm thực.
7. Thành viên 2 thay danh sách tài khoản mẫu bằng dữ liệu API.
8. Cả nhóm kiểm tra luồng dữ liệu hoàn chỉnh với ba role.

---

# Kế hoạch ghép và kiểm tra

1. Hoàn thiện xác thực và phân quyền trước để mọi chức năng đều có role phù hợp.
2. Hoàn thiện môn học để câu hỏi và đề thi có thể liên kết với một môn thật.
3. Hoàn thiện câu hỏi và đề thi để có dữ liệu đầu vào cho phòng thi.
4. Hoàn thiện bài thi, Submission, lịch sử và đáp án sau thời gian kết thúc.
5. Nối dashboard giáo viên và dashboard admin với dữ liệu MongoDB.
6. Thay toàn bộ danh sách tài khoản và số liệu mẫu bằng API thật.
7. Kiểm tra luồng liên kết bằng tài khoản admin, teacher và student.
8. Viết báo cáo, slide và video demo sau khi luồng dữ liệu đã hoạt động.

---

# Trạng thái sau lần triển khai code

Các phần sau đã được nối với API và MongoDB:

- API quản lý tài khoản: danh sách, khóa/mở khóa và xóa tài khoản.
- Giao diện quản trị: thống kê tài khoản, môn học và đề thi lấy dữ liệu thật.
- CRUD câu hỏi: thêm, sửa, xóa câu hỏi và chọn môn học.
- CRUD đề thi: thêm, sửa, xóa đề thi và chọn câu hỏi theo môn.
- Dashboard giáo viên: số câu hỏi, số đề thi, số học sinh tham gia, điểm trung bình, phổ điểm và bài nộp gần đây.
- Dashboard học sinh: số bài đã nộp, điểm trung bình và tổng thời gian thi.
- API thống kê dành cho học sinh và giáo viên.
- Xóa môn học chuyển môn, đề thi và câu hỏi thuộc môn vào Thùng rác theo cùng một đợt.
- Admin có thể khôi phục cả đợt hoặc xóa vĩnh viễn; MongoDB TTL tự dọn dữ liệu sau 30 ngày.

Các chức năng vẫn nên được kiểm tra khi demo:

- Tạo tài khoản mẫu bằng trang đăng ký.
- Chọn môn học trước khi tạo câu hỏi.
- Tạo đề thi trong trang quản lý đề thi của giáo viên.
- Kiểm tra khóa tài khoản bằng tài khoản `student` hoặc `teacher`.
- Kiểm tra dashboard sau ít nhất một bài thi được nộp.
