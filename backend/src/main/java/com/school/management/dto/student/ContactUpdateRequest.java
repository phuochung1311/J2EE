package com.school.management.dto.student;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** GVCN chỉ được sửa thông tin liên hệ của học sinh lớp mình. */
public record ContactUpdateRequest(
        @Pattern(regexp = "^$|^0\\d{9,10}$", message = "Số điện thoại phải bắt đầu bằng 0 và có 10-11 chữ số")
        String phone,
        @Email(message = "Email không hợp lệ")
        @Size(max = 120)
        String email,
        @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
        String address
) {
}
