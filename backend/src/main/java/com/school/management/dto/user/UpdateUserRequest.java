package com.school.management.dto.user;

import com.school.management.entity.Gender;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record UpdateUserRequest(
        @NotBlank(message = "Vui lòng nhập email") @Email(message = "Email không hợp lệ") @Size(max = 120) String email,
        @NotBlank(message = "Vui lòng nhập họ tên") @Size(max = 100) String fullName,
        @Pattern(regexp = "^$|^0\\d{9,10}$", message = "Số điện thoại không hợp lệ") String phone,
        Gender gender,
        LocalDate dob,
        @Size(max = 255) String address
) {
}
