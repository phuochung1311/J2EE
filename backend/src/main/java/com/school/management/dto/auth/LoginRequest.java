package com.school.management.dto.auth;

import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "{validation.login.required}") String username,
        @NotBlank(message = "{validation.password.required}") String password
) {
}
