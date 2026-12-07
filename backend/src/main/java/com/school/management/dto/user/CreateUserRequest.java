package com.school.management.dto.user;

import com.school.management.entity.Gender;
import com.school.management.entity.RoleCode;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record CreateUserRequest(
        @NotBlank(message = "{validation.username.required}")
        @Pattern(regexp = "^[a-zA-Z0-9._]{3,50}$", message = "{validation.username.pattern}")
        String username,
        @NotBlank(message = "{validation.email.required}") @Email(message = "{validation.email.invalid}") @Size(max = 120) String email,
        @NotBlank(message = "{validation.fullName.required}") @Size(max = 100) String fullName,
        @Pattern(regexp = "^$|^0\\d{9,10}$", message = "{validation.phone.invalid}") String phone,
        Gender gender,
        LocalDate dob,
        @Size(max = 255) String address,
        @NotNull(message = "{validation.role.required}") RoleCode role,
        /** Bỏ trống để hệ thống tự sinh mật khẩu. */
        @Size(min = 6, max = 64, message = "{validation.password.size}") String password
) {
}
