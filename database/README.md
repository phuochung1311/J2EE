# Cơ sở dữ liệu

Hệ quản trị: **MySQL 8**, database `school_j2ee`, bảng mã `utf8mb4`.

| File | Nội dung |
| --- | --- |
| `schema.sql` | Tạo database và 11 bảng (xóa database cũ nếu đã có) |
| `seed.sql` | Dữ liệu mẫu: 1 admin, 30 GVCN, 8 phụ huynh, 30 lớp, 12 môn, 300 học sinh, 14.400 điểm, 3 khoản thu |
| `tools/generate_seed.py` | Script sinh `seed.sql` từ dữ liệu của đồ án Swing cũ |

## Cách nạp

Chạy ở thư mục gốc của project, trên PowerShell, CMD hay macOS/Linux đều được:

```powershell
mysql -u root -p --default-character-set=utf8mb4 -e "source database/schema.sql"
mysql -u root -p --default-character-set=utf8mb4 -e "source database/seed.sql"
```

Có thể thay bằng cách mở 2 file này trong MySQL Workbench hoặc phpMyAdmin rồi chạy lần lượt. Chạy lại `schema.sql` sẽ xóa sạch dữ liệu cũ.

## Tài khoản mẫu (mật khẩu đều là `123456`)

`seed.sql` không chứa mật khẩu: cột `password_hash` để `NULL`. Lần đầu backend khởi động, `InitialPasswordSetter` lấy mật khẩu mặc định (`DEFAULT_PASSWORD` trong `backend/.env`, mặc định `123456`), mã hóa BCrypt bằng `PasswordEncoder` rồi lưu vào DB. Vì vậy phải chạy backend ít nhất một lần sau khi nạp `seed.sql` thì mới đăng nhập được.

| Vai trò | Username | Ghi chú |
| --- | --- | --- |
| Admin | `admin` | |
| GVCN | `gv01` … `gv30` | `gv01` chủ nhiệm 10A1, `gv02` chủ nhiệm 10A2, … |
| Phụ huynh | `ph01` … `ph07` | Mỗi người có 1 con học lớp 10A1 |
| Phụ huynh | `phuhuynh` | Có 2 con (lớp 10A1 và 10A2) |

Email mẫu dùng tên miền `example.com`. Muốn thử đăng nhập Google thì sửa email của tài khoản thành Gmail thật.

## Sơ đồ quan hệ (ERD)

```mermaid
erDiagram
    roles ||--o{ users : "phân quyền"
    users ||--o{ password_reset_tokens : "quên mật khẩu"
    users |o--o| classes : "chủ nhiệm"
    classes ||--o{ students : "gồm"
    users ||--o{ parent_students : "phụ huynh"
    students ||--o{ parent_students : "con"
    students ||--o{ scores : "có điểm"
    subjects ||--o{ scores : "môn"
    classes |o--o{ fees : "khoản thu riêng lớp"
    fees ||--o{ student_fees : "áp cho"
    students ||--o{ student_fees : "phải đóng"
    student_fees ||--o{ payments : "thanh toán"
    users |o--o{ payments : "người trả"

    roles { int id PK  varchar code "ADMIN, TEACHER, PARENT"  varchar name }
    users { int id PK  varchar username UK  varchar email UK  varchar password_hash  varchar full_name  int role_id FK  varchar auth_provider "LOCAL, GOOGLE"  boolean enabled }
    password_reset_tokens { int id PK  int user_id FK  varchar token UK  datetime expires_at  datetime used_at }
    subjects { int id PK  varchar code UK  varchar name UK  boolean active }
    classes { int id PK  varchar name UK  int grade_level  int homeroom_teacher_id FK }
    students { int id PK  varchar student_code UK  varchar full_name  date dob  varchar status  int class_id FK }
    parent_students { int parent_id PK  int student_id PK  varchar relationship }
    scores { int id PK  int student_id FK  int subject_id FK  varchar score_type "REGULAR, TEST_45, MIDTERM, FINAL"  decimal value }
    fees { int id PK  varchar name  decimal amount  date due_date  int class_id FK }
    student_fees { int id PK  int fee_id FK  int student_id FK  decimal amount  varchar status "UNPAID, PAID" }
    payments { int id PK  int student_fee_id FK  int payer_id FK  varchar order_id UK  varchar status "PENDING, SUCCESS, FAILED"  varchar trans_id }
```

## Quy tắc nghiệp vụ gắn với dữ liệu

- **Phạm vi 1 học kỳ:** không có bảng năm học/học kỳ. Tên học kỳ (HK1 2025-2026) nằm trong cấu hình backend. `students.class_id` là lớp của học kỳ đó.
- **Điểm trung bình môn** = (Điểm 15 phút × 1 + Điểm 1 tiết × 2 + Giữa kỳ × 2 + Cuối kỳ × 3) / tổng hệ số của các cột đã có điểm. Giữ nguyên công thức của đồ án cũ.
- **Điểm trung bình học kỳ** = trung bình cộng điểm trung bình các môn.
- **Xếp loại học lực:** Xuất sắc ≥ 9.0, Giỏi ≥ 8.0, Khá ≥ 6.5, Trung bình ≥ 5.0, Yếu ≥ 3.5, còn lại Kém.
- **Khoản thu:** `fees.class_id = NULL` là khoản áp dụng cho toàn trường. Khi Admin tạo khoản thu, hệ thống sinh 1 dòng `student_fees` cho mỗi học sinh đang học thuộc phạm vi đó.
- **Thanh toán:** mỗi lần phụ huynh bấm thanh toán tạo 1 dòng `payments` trạng thái `PENDING`. Khi VNPay báo thành công, `payments.status = SUCCESS` và `student_fees.status = PAID`.

## So với DB của đồ án Swing cũ

- **Bỏ:** `years`, `terms`, `rooms`, `timetables`, `detail_timetable`, `notifications`, `conduct_grade`, `teachers_subjects`, `teachers_classes`, `students_classes`, `functions`, `function_details`, `roles_functions_details`.
- **Tách:** bảng `users` cũ chứa cả giáo viên lẫn học sinh. Nay `users` chỉ chứa người đăng nhập, học sinh nằm ở bảng `students`.
- **Thêm:** `parent_students`, `fees`, `student_fees`, `payments`, `password_reset_tokens`. Thêm cột `email`, `auth_provider`, `google_id` vào `users`.
- **Mật khẩu:** đổi từ SHA-256 sang BCrypt.
