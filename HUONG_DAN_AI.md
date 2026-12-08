# Hướng dẫn bật tính năng nhận xét học lực bằng AI (Spring AI + Gemini)

GVCN bấm một nút, AI viết lời nhận xét học lực của học sinh từ điểm số. Nhận xét có thể kèm vào email bảng điểm gửi phụ huynh.
Phần giải thích chi tiết (Spring AI là gì, cơ chế, chống lạm dụng): `diem-cong/BUOC3_SPRING_AI_GIAI_THICH.md` trong thư mục dự án.

> Không có key thì tính năng AI **tự tắt**, mọi chức năng khác vẫn chạy bình thường.

---

## 1. Lấy API key Gemini (miễn phí, khoảng 2 phút)

1. Vào **https://aistudio.google.com** và đăng nhập Gmail (nên dùng Gmail của đồ án).
2. Bấm **Get API key** › **Create API key**. Chọn một project có sẵn hoặc tạo project mới.
3. Copy key (bắt đầu bằng `AIza...`).
4. **Không** gắn tài khoản thanh toán (billing) cho project này. Khi đó dùng hết hạn mức miễn phí thì Google chỉ báo lỗi, không trừ tiền.
5. Không dán key vào chat, README, báo cáo hay commit lên GitHub.

## 2. Điền key

Mở `backend\.env` (nếu chưa có thì `Copy-Item backend\.env.example backend\.env`) và thêm các dòng sau:

```properties
GEMINI_API_KEY=AIza...dán-key-vào-đây
GEMINI_MODEL=gemini-3.5-flash-lite
AI_MAX_PER_MINUTE=10
AI_MAX_PER_DAY=200
```

- `GEMINI_MODEL`: trong AI Studio, mục **Rate limit** hoặc danh sách model, chọn một model **Flash / Flash-Lite** đang miễn phí. Nếu backend báo "Không tìm thấy model AI" thì đổi sang model khác ở đó.
- `AI_MAX_PER_MINUTE`: số nhận xét **mới** tối đa mỗi GVCN tạo được trong 1 phút. `AI_MAX_PER_DAY`: tổng số lần gọi AI tối đa của cả hệ thống trong 1 ngày. Nên đặt thấp hơn hạn mức miễn phí mà AI Studio hiển thị.

## 3. Khởi động lại backend

| Đang chạy bằng | Lệnh |
| --- | --- |
| Maven (`mvnw`) | Dừng bằng `Ctrl + C`, rồi `cd backend; .\mvnw.cmd clean spring-boot:run` |
| Docker | `docker compose up -d --build backend` (phải build lại vì code backend đã thay đổi) |

Trong log backend, tìm dòng:
```
AI bật: nhận xét học lực dùng Spring AI + Google Gemini
```
Nếu thấy `AI tắt: chưa cấu hình GEMINI_API_KEY` thì key chưa được đọc (sai tên biến, hoặc chưa khởi động lại).

Kiểm tra nhanh: `curl.exe http://localhost:8080/api/auth/info` phải có `"aiEnabled":true`.

Frontend cũng phải build lại nếu chạy bằng Docker: `docker compose up -d --build` (build lại cả hai cho chắc).

## 4. Dùng thử

1. Đăng nhập `gv01` / `123456`, vào **Nhập điểm** › tab **Tổng hợp & xếp loại**.
2. Bấm tên một học sinh để mở **Kết quả học tập**. Kéo xuống cuối có khung **Nhận xét (AI gợi ý)**. Bấm **Tạo nhận xét**, đợi 1 đến 5 giây.
3. Bấm **Tạo lại** nếu muốn AI viết lại. Mở lại học sinh đã tạo thì nhận xét có nhãn "Đã tạo trước đó" (lấy từ bộ nhớ tạm, không gọi AI nữa, trừ khi điểm đã thay đổi).
4. Bấm **Gửi phụ huynh**, tick **Kèm nhận xét của GVCN**. Hiện bảng các em đang học, mỗi em một ô nhận xét (tiếng Việt). Bấm nút robot ở từng dòng hoặc **AI viết cho các em còn trống** để AI viết nháp, rồi **sửa trực tiếp** trong ô; em nào để trống thì email không có phần nhận xét. Bấm **Gửi email** (cần đã cấu hình `MAIL_USERNAME` / `MAIL_PASSWORD`): email có khung "Nhận xét của giáo viên chủ nhiệm" với **đúng nội dung trong ô**. Nếu vượt giới hạn số lần AI mỗi phút thì việc viết hàng loạt dừng lại, đợi 1 phút rồi bấm tiếp.

Gợi ý khi demo: tạo nhận xét trước cho vài em trong phiếu điểm, sau đó mới gửi email. Những em đã tạo sẽ được dùng lại ngay, không tốn lượt gọi AI.

## 5. Lỗi thường gặp

| Thông báo | Cách xử lý |
| --- | --- |
| Không thấy khung "Nhận xét (AI gợi ý)" | Backend chưa bật AI (`aiEnabled` là `false`). Xem mục 3. Tải lại trang sau khi khởi động lại backend |
| "GEMINI_API_KEY không hợp lệ..." | Key copy thiếu hoặc thừa ký tự, hoặc key đã bị xóa. Tạo key mới trong AI Studio |
| "Không tìm thấy model AI..." | Tên `GEMINI_MODEL` sai hoặc model đã ngừng. Chọn model Flash/Flash-Lite đang có trong AI Studio |
| "Đã hết hạn mức miễn phí của Gemini..." | Gọi quá nhiều trong phút hoặc trong ngày. Đợi một lúc (hạn mức ngày reset lúc 0h giờ Mỹ, khoảng 14h-15h giờ Việt Nam) |
| "Bạn tạo nhận xét quá nhanh..." | Giới hạn của chính hệ thống (`AI_MAX_PER_MINUTE`). Đợi 1 phút |
| "Hệ thống đã dùng hết ... lượt AI hôm nay" | Giới hạn `AI_MAX_PER_DAY`. Tăng giá trị trong `.env` hoặc đợi sang ngày |
| "AI phản hồi quá lâu..." | Mạng chậm. Thử lại. Có thể tăng `AI_TIMEOUT_SECONDS` (mặc định 20) |
| "Không gọi được AI..." | Mất mạng hoặc Google đang lỗi. Xem log backend dòng `Gọi AI lỗi:` |

## 6. Kiểm thử

`cd backend; .\mvnw.cmd clean test`: **116 test**, trong đó các test AI (`AiCommentServiceTest`, `AiRateLimiterTest`, `AiEnvironmentPostProcessorTest`, các test AI trong `TeacherScoreControllerTest`) dùng **AI giả lập (Mockito)**. Vì vậy test **không gọi Gemini thật**, không cần key và không tốn hạn mức.
