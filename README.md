# Hệ thống quản lý học sinh (đồ án J2EE)

Viết lại đồ án Java Swing cũ thành ứng dụng web gồm 2 phần trong cùng repo:

| Thư mục | Nội dung |
| --- | --- |
| `backend/` | REST API Spring Boot 3 (Java 17): Spring Web, Spring Data JPA, Spring Security + JWT, OAuth2 Google, Spring Mail, MoMo |
| `frontend/` | React 18 + Vite, Ant Design, React Router, Axios, Recharts |
| `database/` | `schema.sql`, `seed.sql` (MySQL 8) và sơ đồ ERD |
| `src/` | Code Swing cũ, giữ lại để tham khảo |

## Chạy nhanh

1. Tạo database và dữ liệu mẫu:

   ```bash
   mysql -u root -p < database/schema.sql
   mysql -u root -p < database/seed.sql
   ```
2. Backend: sao chép `backend/.env.example` thành `backend/.env`, điền mật khẩu MySQL, rồi chạy

   ```bash
   cd backend
   mvnw.cmd spring-boot:run      # Windows
   ./mvnw spring-boot:run        # macOS / Linux
   ```
   API chạy ở `http://localhost:8080`.
3. Frontend:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Mở `http://localhost:5173`.

Tài khoản mẫu và mô tả bảng: xem [database/README.md](database/README.md).
