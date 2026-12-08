# Hướng dẫn chạy hệ thống bằng Docker (Windows)

Tài liệu này đi từ lúc **chưa cài gì** tới lúc mở được web trên trình duyệt. Làm lần lượt từ trên xuống.
Tất cả lệnh chạy trong **PowerShell**.

---

## 0. Docker sẽ chạy những gì?

`docker-compose.yml` ở thư mục gốc tạo 3 container chạy cùng lúc:

```
Trình duyệt ──► frontend (nginx, React đã build)    http://localhost:5173
     │
     └──────► backend (Spring Boot, Java 17)        http://localhost:8080
                    │
                    └──► mysql (MySQL 8.0)          localhost:3307 (trong Docker là mysql:3306)
```

| Container | Image | Build từ | Ghi chú |
| --- | --- | --- | --- |
| `mysql` | `mysql:8.0` (có sẵn) | | Lần đầu tự chạy `database/schema.sql` rồi `database/seed.sql`. Dữ liệu lưu trong volume `qlhs_mysql-data`, tắt máy không mất |
| `backend` | `qlhs-backend` | `backend/Dockerfile` | Maven build file jar bên trong Docker, nên máy **không cần cài JDK** |
| `frontend` | `qlhs-frontend` | `frontend/Dockerfile` + `frontend/nginx.conf` | Node build React, nginx phục vụ file tĩnh, nên máy **không cần cài Node.js** |

Frontend vẫn dùng cổng **5173** như lúc `npm run dev`, nên `VNPAY_RETURN_URL`, `FRONTEND_URL` và redirect URI của Google **không phải sửa gì**.

---

## 1. Kiểm tra máy

- Windows 10 64-bit (bản 22H2 trở lên) hoặc Windows 11. Yêu cầu mới nhất: https://docs.docker.com/desktop/setup/install/windows-install/
- RAM từ 8 GB (Docker dùng khoảng 2 đến 3 GB khi chạy cả 3 container).
- Ổ đĩa trống khoảng 5 GB (image MySQL, Maven, Node, nginx).
- **Ảo hóa phải được bật**: mở Task Manager (`Ctrl + Shift + Esc`) › tab **Performance** › **CPU**, dòng **Virtualization** phải là **Enabled**.
  Nếu là Disabled: khởi động lại máy, vào BIOS/UEFI (thường bấm `F2`, `F10`, `Del` hoặc `Esc` lúc mở máy), bật **Intel VT-x / Intel Virtualization Technology** hoặc **AMD-V / SVM Mode**, lưu lại rồi khởi động.

---

## 2. Cài WSL 2

Docker Desktop trên Windows chạy trên WSL 2 (Linux bên trong Windows).

1. Bấm **Start**, gõ `PowerShell`, chuột phải › **Run as administrator**.
2. Chạy:
   ```powershell
   wsl --install --no-distribution
   ```
   Nếu báo WSL đã cài rồi thì chạy `wsl --update` cho chắc.
3. **Khởi động lại máy.**
4. Kiểm tra (PowerShell thường):
   ```powershell
   wsl --version
   ```
   Thấy dòng `WSL version: 2.x.x` là được.

---

## 3. Cài Docker Desktop

1. Tải **Docker Desktop for Windows (AMD64)** tại https://www.docker.com/products/docker-desktop/
   (máy chip ARM như Surface Pro X thì chọn bản ARM64).
2. Chạy file `Docker Desktop Installer.exe`. Ở màn hình cấu hình, **tích "Use WSL 2 instead of Hyper-V"**. Bấm OK, đợi cài xong, bấm **Close and restart** (hoặc tự khởi động lại máy).
3. Mở **Docker Desktop** từ menu Start. Bấm **Accept** điều khoản. Màn hình đăng nhập có thể bấm **Skip** (không cần tài khoản Docker).
4. Đợi góc dưới bên trái hiện **Engine running** (màu xanh).
5. Kiểm tra trong PowerShell:
   ```powershell
   docker version
   docker compose version
   docker run --rm hello-world
   ```
   Lệnh cuối in ra `Hello from Docker!` là Docker đã chạy đúng.

> Mỗi lần muốn chạy project bằng Docker, **Docker Desktop phải đang mở** (biểu tượng cá voi ở khay hệ thống). Có thể bật *Settings › General › Start Docker Desktop when you sign in* để tự mở cùng Windows.

---

## 4. Chuẩn bị project

### 4.1 Mở PowerShell ở thư mục gốc project

Thư mục gốc là thư mục có `docker-compose.yml`, `backend\`, `frontend\`, `database\`.

```powershell
cd D:\duong-dan\toi\project      # sửa theo máy bạn
dir docker-compose.yml           # phải thấy file này
```

Mẹo: trong File Explorer, mở thư mục gốc, bấm vào thanh địa chỉ, gõ `powershell` rồi Enter.

### 4.2 Tạo file `backend\.env`

Nếu đã có `backend\.env` từ lúc chạy bằng `mvnw` thì **dùng luôn**, bỏ qua bước này.

```powershell
Copy-Item backend\.env.example backend\.env
notepad backend\.env
```

Điền các giá trị (giữ nguyên dòng nào không dùng):

| Biến | Cần không | Cách lấy |
| --- | --- | --- |
| `JWT_SECRET` | Nên có | Chạy lệnh dưới đây, dán kết quả vào |
| `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` | Khi demo VNPay | Email VNPay sandbox gửi |
| `VNPAY_RETURN_URL` | Giữ nguyên | `http://localhost:5173/payment/vnpay-result` |
| `MAIL_USERNAME`, `MAIL_PASSWORD` | Khi demo email | Gmail + App Password 16 ký tự |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Khi demo Google | Google Cloud Console |
| `GEMINI_API_KEY` | Khi demo AI | https://aistudio.google.com › Get API key (miễn phí), xem `HUONG_DAN_AI.md` |
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | **Không cần** | Khi chạy Docker, 3 dòng này bị `docker-compose.yml` ghi đè để trỏ vào container `mysql` |
| `SEMESTER_NAME` | Không | Trong Docker, tên học kỳ đặt trong `docker-compose.yml` (mục `backend` › `environment`) |

Tạo `JWT_SECRET`:
```powershell
$b = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); [Convert]::ToBase64String($b)
```

Không có file `backend\.env` thì backend vẫn chạy (dùng giá trị mặc định), chỉ là VNPay, email, Google bị tắt.

### 4.3 Tắt các bản đang chạy trực tiếp

Docker dùng cổng **5173** và **8080**. Nếu đang mở `npm run dev` hoặc `mvnw spring-boot:run` thì bấm `Ctrl + C` ở các cửa sổ đó trước.
MySQL cài sẵn trên máy (cổng 3306) **không cần tắt**, vì MySQL trong Docker dùng cổng 3307.

---

## 5. Chạy lần đầu

```powershell
docker compose up -d --build
```

- `--build`: build image backend và frontend từ code hiện tại.
- `-d`: chạy nền, trả lại cửa sổ PowerShell.
- Lần đầu mất khoảng **5 đến 10 phút** (tải image MySQL, Maven, Node, nginx và thư viện). Những lần sau chỉ vài giây.

Xem trạng thái:
```powershell
docker compose ps
```

Kết quả đúng (cột STATUS):
```
NAME              SERVICE    STATUS                    PORTS
qlhs-backend-1    backend    Up 30 seconds             0.0.0.0:8080->8080/tcp
qlhs-frontend-1   frontend   Up 30 seconds             0.0.0.0:5173->80/tcp
qlhs-mysql-1      mysql      Up 45 seconds (healthy)   0.0.0.0:3307->3306/tcp
```

Lần đầu MySQL cần khoảng 20 đến 60 giây để nạp dữ liệu mẫu, backend chỉ khởi động sau khi MySQL báo `(healthy)`.

Xem backend đã sẵn sàng chưa:
```powershell
docker compose logs backend
```
Tìm 2 dòng:
```
Started SchoolManagementApplication in ... seconds
Đã đặt mật khẩu ban đầu cho 38 tài khoản mẫu
```

Kiểm tra nhanh API:
```powershell
curl.exe http://localhost:8080/api/auth/info
```
Kết quả: `{"semesterName":"Học kỳ 1 năm học 2025-2026","googleLoginEnabled":false}` (`true` nếu đã điền Google).

### Mở web

Vào **http://localhost:5173**, đăng nhập:

| Vai trò | Tài khoản | Mật khẩu |
| --- | --- | --- |
| Admin | `admin` | `123456` |
| GVCN 10A1 | `gv01` | `123456` |
| Phụ huynh 2 con | `phuhuynh` | `123456` |

Trang Tổng quan của Admin hiện 300 hồ sơ học sinh, 30 lớp là dữ liệu mẫu đã nạp đúng.

---

## 6. Công việc hằng ngày

| Muốn làm gì | Lệnh |
| --- | --- |
| Bật lại (sau khi tắt máy) | Mở Docker Desktop, rồi `docker compose up -d` |
| Tắt (giữ dữ liệu) | `docker compose down` |
| Xem log trực tiếp | `docker compose logs -f backend` (bấm `Ctrl + C` để thoát) |
| Sửa code backend xong | `docker compose up -d --build backend` |
| Sửa code frontend xong | `docker compose up -d --build frontend` |
| Sửa `backend\.env` xong | `docker compose up -d backend` (tạo lại container để đọc .env mới) |
| **Xóa DB, nạp lại dữ liệu mẫu** (trước buổi demo) | `docker compose down -v` rồi `docker compose up -d` |
| Xem dung lượng / dọn image cũ | `docker system df`, `docker image prune` |

`down -v` xóa volume `qlhs_mysql-data`, nên mọi dữ liệu đã nhập (điểm, khoản thu, giao dịch) mất hết. `seed.sql` và `schema.sql` chỉ được chạy khi volume còn trống, vì vậy sửa 2 file này xong cũng phải `down -v` thì mới có tác dụng.

Trong Docker Desktop cũng có thể bấm Start/Stop, xem log ở tab **Containers › qlhs**.

---

## 7. Xem dữ liệu MySQL trong Docker

MySQL Workbench / DBeaver / phpMyAdmin kết nối:

| Mục | Giá trị |
| --- | --- |
| Host | `127.0.0.1` |
| Port | **`3307`** |
| User | `root` |
| Password | `qlhs123` |
| Database | `school_j2ee` |

Hoặc mở dòng lệnh MySQL ngay trong container:
```powershell
docker compose exec mysql mysql -uroot -pqlhs123 school_j2ee
```
Thử `SELECT COUNT(*) FROM students;` (ra 300), gõ `exit` để thoát.

**Đổi mật khẩu MySQL** (không bắt buộc, chỉ dùng trên máy mình): tạo file `.env` ở **thư mục gốc** (khác `backend\.env`) với một dòng `MYSQL_ROOT_PASSWORD=matkhaumoi`. Mật khẩu chỉ được đặt khi tạo volume lần đầu, nên nếu đã chạy rồi phải `docker compose down -v` trước.

---

## 8. Lỗi thường gặp

| Hiện tượng | Nguyên nhân và cách sửa |
| --- | --- |
| `error during connect ... open //./pipe/dockerDesktopLinuxEngine` hoặc `Cannot connect to the Docker daemon` | Docker Desktop chưa mở hoặc chưa chạy xong. Mở Docker Desktop, đợi **Engine running** rồi chạy lại |
| Docker Desktop báo **Virtualization support not detected** | Chưa bật ảo hóa trong BIOS (mục 1) |
| Docker Desktop báo **WSL needs updating** / `WSL 2 installation is incomplete` | PowerShell (Admin): `wsl --update`, khởi động lại máy |
| `Bind for 0.0.0.0:8080 failed: port is already allocated` (hoặc 5173, 3307) | Cổng đang bị chương trình khác dùng, thường là `mvnw spring-boot:run` / `npm run dev` còn mở. Tìm chương trình: `netstat -ano \| findstr :8080`, số cuối dòng là PID, tắt bằng `Stop-Process -Id <PID>` |
| `docker compose ps` thấy backend `Restarting` | Xem `docker compose logs backend`. Hay gặp: `JWT_SECRET phải dài ít nhất 32 ký tự` (sửa `backend\.env`, chạy `docker compose up -d backend`) |
| Backend báo `Communications link failure` | MySQL chưa sẵn sàng hoặc đã bị xóa. Kiểm tra `docker compose ps` thấy mysql `(healthy)`; nếu không, xem `docker compose logs mysql` |
| Đăng nhập báo sai mật khẩu với `admin` / `123456` | Dữ liệu cũ trong volume đã đổi mật khẩu. Reset: `docker compose down -v` rồi `docker compose up -d` |
| Bảng trống / không có học sinh | Volume được tạo trước khi có file seed. `docker compose down -v` rồi `up -d` |
| Build lỗi lúc tải thư viện (`Could not transfer artifact`, `npm ERR! network`) | Mạng chập chờn hoặc bị chặn. Chạy lại `docker compose up -d --build`. Mạng trường hay công ty có proxy thì thử mạng khác (4G) |
| Web mở được nhưng báo lỗi mạng / không đăng nhập được | Backend chưa khởi động xong (đợi dòng `Started ...` trong log), hoặc cổng 8080 bị chương trình khác chiếm |
| Thanh toán VNPay xong quay về báo 401 | `VNPAY_RETURN_URL` trong `backend\.env` phải là `http://localhost:5173/payment/vnpay-result` |
| Sửa code mà web không đổi | Quên `--build`. Chạy `docker compose up -d --build` |
| Hết dung lượng ổ C | `docker system prune` (xóa image/container không dùng). Không dùng thêm `--volumes` nếu muốn giữ DB |

---

## 9. Giải thích các file (để trình bày và trả lời thầy)

**`backend/Dockerfile`** (multi-stage build)
1. Giai đoạn `build` dùng image `maven:3.9-eclipse-temurin-17`: copy `pom.xml` rồi tải thư viện trước (layer này được cache, lần sau build nhanh), sau đó copy `src` và `mvn package -DskipTests` ra file jar.
2. Giai đoạn chạy dùng `eclipse-temurin:17-jre`: chỉ chứa JRE + file jar, nên image nhỏ hơn nhiều so với image có Maven và mã nguồn.

**`frontend/Dockerfile`** (multi-stage build)
1. `node:20-alpine` chạy `npm ci` và `npm run build`. `VITE_API_URL` được truyền vào lúc build (build arg) vì Vite "đóng" giá trị này vào file JS.
2. `nginx:1.27-alpine` phục vụ thư mục `dist`. `nginx.conf` có `try_files ... /index.html` để các đường dẫn của React Router (vd `/payment/vnpay-result`) không bị 404 khi mở trực tiếp.

**`docker-compose.yml`**
- `mysql`: mount `schema.sql`, `seed.sql` vào `/docker-entrypoint-initdb.d/` (MySQL tự chạy khi volume trống); `healthcheck` bằng `mysqladmin ping` qua TCP để chỉ báo khỏe khi đã nạp xong dữ liệu.
- `backend`: `depends_on: condition: service_healthy` nên chỉ khởi động khi MySQL sẵn sàng; `env_file` đọc `backend/.env`; `environment` ghi đè `DB_URL` thành `jdbc:mysql://mysql:3306/...` (trong mạng Docker, các container gọi nhau bằng tên dịch vụ).
- `frontend`: map cổng 5173 của máy vào cổng 80 của nginx.
- `volumes: mysql-data`: dữ liệu MySQL nằm ngoài container, xóa/tạo lại container không mất dữ liệu.

**`.dockerignore`**: không đưa `target/`, `node_modules/`, `.env` vào image (build nhanh hơn và không lộ bí mật vào image).

**Câu hỏi có thể gặp**
- *Vì sao trình duyệt gọi thẳng `localhost:8080` chứ không qua nginx?* Để giữ nguyên luồng đăng nhập Google (redirect URI ở cổng 8080) và cấu hình CORS sẵn có. Khi deploy lên cloud chỉ cần đổi `VITE_API_URL` lúc build.
- *Test có chạy trong Docker không?* Không. Build image dùng `-DskipTests` cho nhanh; test chạy riêng bằng `.\mvnw.cmd test` (116 test, xem README).
- *IPN VNPay có chạy trong Docker không?* Chưa, vì backend vẫn chỉ ở `localhost`, VNPay không gọi vào được. Kết quả thanh toán vẫn được ghi nhận qua trang `/payment/vnpay-result`. IPN sẽ chạy khi deploy lên cloud (bước 4).
