package com.school.management.dto.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(
        String currentPassword,
        @NotBlank(message = "{validation.newPassword.required}")
        @Size(min = 6, max = 64, message = "{validation.newPassword.size}") String newPassword
) {
}
