package com.school.management.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(
        String currentPassword,
        @NotBlank(message = "Vui lòng nhập mật khẩu mới")
        @Size(min = 6, max = 64, message = "Mật khẩu mới phải từ 6 đến 64 ký tự") String newPassword
) {
}
