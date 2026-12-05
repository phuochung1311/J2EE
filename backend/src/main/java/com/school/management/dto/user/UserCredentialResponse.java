package com.school.management.dto.user;

/** Trả về khi tạo tài khoản hoặc đặt lại mật khẩu, để Admin báo cho người dùng. */
public record UserCredentialResponse(UserDto user, String generatedPassword, boolean emailSent) {
}
