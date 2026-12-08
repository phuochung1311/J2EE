# Hệ thống quản lý học sinh (đồ án J2EE)

Viết lại đồ án Java Swing cũ thành ứng dụng web gồm 2 phần trong cùng repo:

| Thư mục | Nội dung |
| --- | --- |
| `backend/` | REST API Spring Boot 3 (Java 17): Spring Web, Spring Data JPA, Spring Security + JWT, OAuth2 Google, Spring Mail, VNPay, **Spring AI** (Google Gemini) |
| `frontend/` | React 18 + Vite, Ant Design, React Router, Axios, Recharts, i18next (đa ngôn ngữ Việt / Anh / Nhật) |
| `database/` | `schema.sql`, `seed.sql` (MySQL 8) và sơ đồ ERD |
| `HUONG_DAN_AI.md` | Bật tính năng nhận xét học lực bằng AI |
| `docker-compose.yml` | Chạy cả hệ thống (MySQL + backend + frontend) bằng Docker, xem [HUONG_DAN_DOCKER.md](HUONG_DAN_DOCKER.md) |

Có 2 cách chạy:

- **Cách 1, chạy bằng Docker** (dễ nhất, không cần cài Java, Node.js, MySQL): xem mục [Chạy bằng Docker](#chạy-bằng-docker-docker-compose).
- **Cách 2, chạy trực tiếp trên máy** (dùng khi sửa code): xem mục [Chạy nhanh](#chạy-nhanh-windows-powershell).

## Chức năng theo vai trò

| Vai trò | Chức năng |
| --- | --- |
| **Admin** (giáo vụ) | Tổng quan toàn trường · Hồ sơ học sinh (thêm/sửa/xóa, lọc, nhập Excel) · Lớp học (GVCN, phân lớp, chuyển lớp) · Môn học · Xem bảng điểm mọi lớp, xuất Excel · Khoản thu, xác nhận thu tiền mặt, lịch sử giao dịch · Tài khoản (tạo, khóa, đặt lại mật khẩu, liên kết phụ huynh với học sinh) |
| **GVCN** | Tổng quan lớp · Xem hồ sơ và sửa liên hệ học sinh lớp mình · Nhập điểm tất cả các môn, tính TB và xếp loại, xuất Excel, gửi bảng điểm cho phụ huynh qua email · **AI viết nhận xét học lực** (kèm vào email) · Theo dõi học phí của lớp |
| **Phụ huynh** | Tổng quan các con · Xem kết quả học tập · Xem học phí và thanh toán VNPay · Lịch sử thanh toán |
| Chung | Đăng nhập mật khẩu hoặc Google · Quên mật khẩu qua email · Đổi mật khẩu, sửa thông tin cá nhân · **Chọn ngôn ngữ Tiếng Việt / English / 日本語** |

Công thức điểm: TB môn = Σ(điểm × hệ số) / Σ hệ số các cột đã có điểm (15 phút ×1, 1 tiết ×2, giữa kỳ ×2, cuối kỳ ×3). TB học kỳ = trung bình cộng TB các môn. Xếp loại: Xuất sắc ≥ 9.0, Giỏi ≥ 8.0, Khá ≥ 6.5, Trung bình ≥ 5.0, Yếu ≥ 3.5, còn lại Kém.

## Chạy bằng Docker (docker compose)

Cần cài **Docker Desktop**. Hướng dẫn từng bước cho Windows (cài Docker, cấu hình, xử lý lỗi): **[HUONG_DAN_DOCKER.md](HUONG_DAN_DOCKER.md)**.

```powershell
# Tại thư mục gốc project (thư mục có docker-compose.yml)
Copy-Item backend\.env.example backend\.env   # lần đầu, rồi điền JWT_SECRET, VNPAY_*, MAIL_*, GOOGLE_* nếu có
docker compose up -d --build                    # lần đầu mất 5-10 phút để tải và build
docker compose ps                               # đợi cả 3 dịch vụ "Up", mysql "(healthy)"
```

Mở `http://localhost:5173`, đăng nhập `admin` / `123456`.

| Dịch vụ | Địa chỉ trên máy | Ghi chú |
| --- | --- | --- |
| `frontend` (nginx) | http://localhost:5173 | Cùng cổng với `npm run dev`, nên `VNPAY_RETURN_URL`, `FRONTEND_URL` và redirect URI Google giữ nguyên |
| `backend` (Spring Boot) | http://localhost:8080 | Đọc `backend/.env`; riêng DB, `FRONTEND_URL`, `SEMESTER_NAME` do `docker-compose.yml` đặt |
| `mysql` (MySQL 8.0) | `localhost:3307`, user `root`, mật khẩu `qlhs123` | Lần đầu tự chạy `schema.sql` + `seed.sql`. Dữ liệu giữ trong volume `qlhs_mysql-data` |

Lệnh hay dùng: `docker compose logs -f backend` (xem log), `docker compose down` (dừng, giữ dữ liệu), `docker compose down -v` (dừng và **xóa DB**, lần sau nạp lại dữ liệu mẫu), `docker compose up -d --build backend` (build lại sau khi sửa code backend).

Không chạy song song với cách 2: cổng 5173 và 8080 sẽ bị trùng.

## Chạy nhanh (Windows PowerShell)

Mở PowerShell tại thư mục gốc của project (thư mục chứa file README này) và chạy lần lượt.

### 1. Tạo database và dữ liệu mẫu

```powershell
mysql -u root -p --default-character-set=utf8mb4 -e "source database/schema.sql"
mysql -u root -p --default-character-set=utf8mb4 -e "source database/seed.sql"
```

Mỗi lệnh sẽ hỏi mật khẩu MySQL. Lệnh `source` chạy được trên cả PowerShell, CMD và macOS/Linux, và giữ đúng tiếng Việt có dấu.

- Báo `mysql is not recognized`: MySQL chưa có trong PATH. Chạy bằng đường dẫn đầy đủ, ví dụ `& "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p ...`. Nếu dùng XAMPP thì là `& "C:\xampp\mysql\bin\mysql.exe" -u root -p ...`.
- Không dùng `mysql ... < database/schema.sql` trong PowerShell: PowerShell không hỗ trợ dấu `<`.
- Cách khác: mở 2 file trong MySQL Workbench hoặc phpMyAdmin và chạy lần lượt.

### 2. Chạy backend (cửa sổ PowerShell thứ nhất)

```powershell
cd backend
Copy-Item .env.example .env     # chỉ làm lần đầu, sau đó mở .env điền DB_PASSWORD, JWT_SECRET...
.\mvnw.cmd spring-boot:run
```

API chạy ở `http://localhost:8080`. Lần đầu chạy, Maven tải thư viện nên sẽ mất vài phút.

### 3. Chạy frontend (cửa sổ PowerShell thứ hai)

```powershell
cd frontend
npm install                     # chỉ cần chạy lần đầu hoặc khi có thư viện mới
npm run dev
```

Mở `http://localhost:5173`.

- Báo `running scripts is disabled on this system` khi chạy `npm`: chạy một lần `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, chọn `Y`, rồi thử lại.

### macOS / Linux

Giống hệt các bước trên, chỉ khác: `cp .env.example .env` thay cho `Copy-Item`, và `./mvnw spring-boot:run` thay cho `.\mvnw.cmd spring-boot:run`.

Tài khoản mẫu và mô tả bảng: xem [database/README.md](database/README.md). `seed.sql` không lưu sẵn mật khẩu; khi khởi động, backend tự mã hóa mật khẩu mặc định `123456` (BCrypt) cho các tài khoản mẫu.

| Vai trò | Tên đăng nhập | Mật khẩu | Gmail đăng nhập Google |
| --- | --- | --- | --- |
| Admin | `admin` | `123456` | lecongvinh12102005@gmail.com |
| GVCN lớp 10A1 | `gv01` | `123456` | phuochung1311@gmail.com |
| GVCN lớp 10A2 (gv03 là 10A3...) | `gv02` | `123456` | huythieu2005@gmail.com |
| Phụ huynh có 2 con (10A1, 10A2) | `phuhuynh` | `123456` | trananhkhang121105@gmail.com |
| Phụ huynh 1 con (10A1) | `ph01` | `123456` | qlhs.j2ee.demo@gmail.com |

Các Gmail trên là Test user của dự án trên Google Cloud. Muốn thêm người đăng nhập Google: thêm Gmail vào Test users trên Google Cloud, rồi vào Admin › Tài khoản đặt email của tài khoản đó thành Gmail ấy.

## Cấu hình `backend/.env`

| Biến | Bắt buộc | Ý nghĩa |
| --- | --- | --- |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Có | Kết nối MySQL |
| `JWT_SECRET` | Có | Chuỗi ngẫu nhiên ít nhất 32 ký tự để ký token đăng nhập |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Không | Bật nút Đăng nhập Google. Redirect URI: `http://localhost:8080/login/oauth2/code/google`. Để thử, vào Admin › Tài khoản sửa email của một tài khoản thành Gmail của bạn |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | Không | Gmail + App Password 16 ký tự để gửi email. Để trống thì bỏ qua email, link quên mật khẩu in ra log |
| `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` | Có khi dùng VNPay | Nhận qua email khi đăng ký sandbox VNPay (xem mục Thử thanh toán VNPay) |
| `FRONTEND_URL`, `SEMESTER_NAME` | Không | Địa chỉ frontend (CORS, link trong email) và tên học kỳ hiển thị. `.env` được đọc theo bảng mã ISO-8859-1, nên nếu đặt `SEMESTER_NAME` có dấu thì phải viết dạng `\uXXXX` (xem `.env.example`), hoặc bỏ trống để dùng mặc định |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Không | Bật nhận xét học lực bằng AI (Spring AI + Gemini, miễn phí). Để trống thì AI tắt. Xem [HUONG_DAN_AI.md](HUONG_DAN_AI.md) |
| `AI_MAX_PER_MINUTE`, `AI_MAX_PER_DAY` | Không | Chống lạm dụng AI: số nhận xét mới mỗi GVCN/phút (mặc định 10), tổng số lần gọi AI/ngày (mặc định 200) |
| `DEFAULT_PASSWORD` | Không | Mật khẩu ban đầu backend đặt cho tài khoản mẫu chưa có mật khẩu (mặc định `123456`) |

Frontend đọc `VITE_API_URL` trong `frontend/.env` (mặc định `http://localhost:8080/api`).

## Cấu trúc code backend

```
backend/src/main/java/com/school/management
├── config/        SecurityConfig (JWT, phân quyền theo đường dẫn, Google), AppProperties
├── controller/    REST API: /api/auth, /api/admin/**, /api/teacher/**, /api/parent/**, /api/payments/vnpay/ipn
├── dto/           Dữ liệu vào/ra của API (record), tách theo chức năng
├── entity/        Entity JPA ánh xạ 11 bảng
├── exception/     ApiException + GlobalExceptionHandler (lỗi JSON tiếng Việt)
├── repository/    Spring Data JPA repository
├── security/      JwtService, JwtAuthenticationFilter, GoogleLoginHandler
└── service/       Nghiệp vụ: điểm, học phí, VNPay, email, Excel, dashboard
```

Phân quyền 2 lớp: `SecurityConfig` chặn theo đường dẫn (`/api/admin/**` chỉ ADMIN...), còn service kiểm tra dữ liệu (GVCN chỉ lớp mình, phụ huynh chỉ con mình).

## Kiểm thử tự động (Spring Test)

Có **116 test**, chạy không cần MySQL, Gmail, VNPay hay Gemini (chỉ cần JDK 17; không chạy trong Docker).

```powershell
cd backend
.\mvnw.cmd clean test                       # chạy toàn bộ
.\mvnw.cmd test "-Dtest=*ControllerTest"    # chỉ test tầng web
.\mvnw.cmd test "-Dtest=*RepositoryTest"    # chỉ test tầng dữ liệu
.\mvnw.cmd test "-Dtest=AuthControllerTest" # một lớp test
```

Kết quả đúng: `Tests run: 116, Failures: 0, Errors: 0, Skipped: 0` và `BUILD SUCCESS`. Báo cáo từng lớp nằm trong `backend/target/surefire-reports/`. Trong IntelliJ: chuột phải thư mục `backend/src/test/java` › **Run 'All Tests'**.

| Loại | Công cụ | Lớp test | Kiểm tra gì |
| --- | --- | --- | --- |
| Unit test | JUnit 5 + Mockito | `ScoreCalculatorTest`, `VnpaySignerTest`, `JwtServiceTest`, `AiCommentServiceTest`, `AiRateLimiterTest`, `AiEnvironmentPostProcessorTest`, `MessagesTest`, `PasswordChangeTest`, `ScoreMailServiceTest` | Công thức điểm và xếp loại, chữ ký HMAC-SHA512 của VNPay, tạo/đọc JWT, nhận xét AI (AI giả lập: dữ liệu gửi đi ẩn danh, cache, giới hạn tần suất, lỗi thì bỏ qua, không có key thì tắt), 3 file thông báo đồng bộ và mọi mã thông báo trong code đều có bản dịch, mật khẩu mới không trùng mật khẩu cũ, email gửi đúng nhận xét GVCN đã sửa |
| Test tầng web | `@WebMvcTest` + MockMvc + Mockito | `AuthControllerTest`, `SubjectControllerTest`, `TeacherScoreControllerTest`, `PaymentControllerTest`, `I18nWebTest` | Gọi API thật qua bộ lọc JWT và `SecurityConfig`: 401 khi chưa đăng nhập, 403 khi sai vai trò, `@Valid` trả 400, lỗi JSON tiếng Việt, IPN VNPay công khai, GVCN chỉ thao tác lớp mình, API nhận xét AI chỉ cho GVCN và trả 429 khi vượt giới hạn, thông báo lỗi đổi theo header `Accept-Language` (vi/en/ja) |
| Test tầng dữ liệu | `@DataJpaTest` + H2 trong bộ nhớ | `UserRepositoryTest`, `PaymentRepositoryTest`, `ScoreRepositoryTest` | Truy vấn Spring Data JPA: đăng nhập bằng username/email, hủy giao dịch treo (`expirePending`), điểm theo lớp/môn |

Cách hoạt động: test tầng web chỉ nạp controller cần test cùng cấu hình bảo mật thật; tầng service được thay bằng mock (`@MockitoBean`). `WebMvcTestBase` tạo token giả cho từng vai trò (`as(RoleCode.ADMIN)`...). Test tầng dữ liệu dùng H2 thay MySQL, Hibernate tự tạo bảng, mỗi test tự rollback.

## Nhận xét học lực bằng AI (Spring AI + Google Gemini)

GVCN mở phiếu điểm của một học sinh, bấm **Tạo nhận xét**, AI viết 3 đến 5 câu nhận xét từ điểm các môn, TB và xếp loại. Khi **Gửi phụ huynh** có thể tick **Kèm nhận xét của GVCN**: mỗi em một ô nhận xét tiếng Việt, AI viết nháp, GVCN xem và sửa rồi mới gửi; email chứa đúng nội dung trong ô.

- Cài đặt: lấy key miễn phí ở https://aistudio.google.com, điền `GEMINI_API_KEY` vào `backend/.env`, khởi động lại backend. Chi tiết: **[HUONG_DAN_AI.md](HUONG_DAN_AI.md)**.
- Code: `service/AiCommentService` (gọi `ChatClient` của Spring AI), `service/AiRateLimiter`, `config/AiEnvironmentPostProcessor` (không có key thì tắt AI), API `POST /api/teacher/scores/students/{id}/ai-comment`.
- Chống lạm dụng: chỉ GVCN đã đăng nhập, chỉ học sinh lớp mình; giới hạn số lần gọi theo phút/ngày; lưu tạm kết quả theo bảng điểm (điểm không đổi thì không gọi lại); chỉ gửi **số liệu ẩn danh** (không tên, mã học sinh); nhận xét được escape HTML và giới hạn 1200 ký tự khi chèn vào email; AI lỗi thì GVCN vẫn tự viết hoặc để trống.

## Đa ngôn ngữ (Tiếng Việt, English, 日本語)

Bấm nút 🌐 ở góc phải (trang đăng nhập hoặc thanh trên cùng) để đổi ngôn ngữ, không cần tải lại trang. Lựa chọn được lưu trong trình duyệt (`localStorage`, khóa `qlhs_lang`); lần đầu vào thì theo ngôn ngữ của trình duyệt, ngôn ngữ khác thì dùng tiếng Việt.

| Phần | Cách làm |
| --- | --- |
| Giao diện | `i18next` + `react-i18next`. Bản dịch ở `frontend/src/i18n/locales/{vi,en,ja}.json`. Ant Design (lịch, phân trang) và dayjs đổi locale theo; định dạng ngày và tiền tệ đổi theo ngôn ngữ |
| Thông báo từ backend | Frontend gửi header `Accept-Language` kèm mọi request. Backend dịch bằng `MessageSource` của Spring, bản dịch ở `backend/src/main/resources/messages*.properties` (`messages.properties` là tiếng Việt, mặc định). Gồm lỗi nghiệp vụ (`ApiException` mang mã thông báo), lỗi `@Valid`, lỗi 401/403, lỗi từng dòng khi nhập Excel |
| Xuất Excel bảng điểm | Tiêu đề, tên cột, loại điểm, xếp loại theo ngôn ngữ đang chọn |
| Nhận xét AI | Trên phiếu điểm, AI viết theo ngôn ngữ giao diện. Trong khung gửi email, AI viết bản tiếng Việt để GVCN sửa rồi gửi (email phụ huynh luôn là tiếng Việt) |
| Giữ tiếng Việt | Dữ liệu (tên môn, tên lớp, tên học kỳ), email gửi phụ huynh, file Excel mẫu để nhập học sinh, nội dung kết quả giao dịch VNPay lưu trong DB |

Thêm câu chữ mới: thêm cùng một khóa vào cả 3 file JSON (hoặc 3 file `.properties`). Lệnh `npm run lint` trong `frontend` kiểm tra 3 file JSON đủ khóa và mọi `t('...')` trong code đều có bản dịch; `MessagesTest` kiểm tra tương tự cho backend.

## Thử thanh toán VNPay (sandbox)

1. Kiểm tra mạng: `curl.exe -I https://sandbox.vnpayment.vn/paymentv2/vpcpay.html` phải trả trang của VNPay, không phải `403 Forbidden` của nginx.
2. Đăng ký tài khoản test tại https://sandbox.vnpayment.vn/devreg/ (ô URL điền `http://localhost:5173/payment/vnpay-result`). VNPay gửi email có `vnp_TmnCode` và `vnp_HashSecret`.
3. Điền vào `backend/.env`: `VNPAY_TMN_CODE=...` và `VNPAY_HASH_SECRET=...` rồi khởi động lại backend. Không commit file `.env`.
4. Đăng nhập `phuhuynh` / `123456`, vào **Học phí**, bấm **VNPay** ở một khoản chưa đóng. Trên trang VNPay chọn thẻ nội địa, ngân hàng **NCB**, nhập thẻ test: số `9704198526191432198`, tên `NGUYEN VAN A`, ngày phát hành `07/15`, OTP `123456`.
5. VNPay chuyển về `http://localhost:5173/payment/vnpay-result`. Backend kiểm tra chữ ký HMAC-SHA512, số tiền và mã đơn, rồi đánh dấu đã đóng và gửi biên lai.

IPN của VNPay (`GET /api/payments/vnpay/ipn`) chỉ gọi được khi backend có địa chỉ công khai: cấu hình URL IPN trong trang quản trị merchant sandbox, ví dụ qua ngrok `https://<tên-miền-ngrok>/api/payments/vnpay/ipn`. Không có IPN vẫn chạy được nhờ trang trả về.

Code: `service/VnpaySigner` (ký và kiểm tra chữ ký), `service/VnpayService` (tạo URL, xử lý trang trả về và IPN), `controller/PaymentController`.

