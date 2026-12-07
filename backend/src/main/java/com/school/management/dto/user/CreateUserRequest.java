package com.school.management.dto.user;

import com.school.management.entity.Gender;
import com.school.management.entity.RoleCode;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record CreateUserRequest(
        @NotBlank(message = "Vui lòng nhập tên đăng nhập")
        @Pattern(regexp = "^[a-zA-Z0-9._]{3,50}$", message = "Tên đăng nhập 3-50 ký tự, chỉ gồm chữ không dấu, số, dấu chấm, gạch dưới")
        String username,
        @NotBlank(message = "Vui lòng nhập email") @Email(message = "Email không hợp lệ") @Size(max = 120) String email,
        @NotBlank(message = "Vui lòng nhập họ tên") @Size(max = 100) String fullName,
        @Pattern(regexp = "^$|^0\\d{9,10}$", message = "Số điện thoại không hợp lệ") String phone,
        Gender gender,
        LocalDate dob,
        @Size(max = 255) String address,
        @NotNull(message = "Vui lòng chọn vai trò") RoleCode role,
        /** Bỏ trống để hệ thống tự sinh mật khẩu. */
        @Size(min = 6, max = 64, message = "Mật khẩu phải từ 6 đến 64 ký tự") String password
) {
}
