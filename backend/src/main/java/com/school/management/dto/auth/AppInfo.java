package com.school.management.dto.auth;

/** Thông tin công khai hiển thị ở trang đăng nhập. */
/** aiEnabled: máy chủ đã cấu hình GEMINI_API_KEY (frontend dùng để hiện/ẩn nút nhận xét AI). */
public record AppInfo(String semesterName, boolean googleLoginEnabled, boolean aiEnabled) {
}
