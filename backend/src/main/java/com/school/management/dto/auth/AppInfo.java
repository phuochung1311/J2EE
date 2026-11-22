package com.school.management.dto.auth;

/** Thông tin công khai hiển thị ở trang đăng nhập. */
public record AppInfo(String semesterName, boolean googleLoginEnabled) {
}
