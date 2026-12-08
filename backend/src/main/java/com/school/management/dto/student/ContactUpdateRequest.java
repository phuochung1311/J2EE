package com.school.management.dto.student;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** GVCN chỉ được sửa thông tin liên hệ của học sinh lớp mình. */
public record ContactUpdateRequest(
        @Pattern(regexp = "^$|^0\\d{9,10}$", message = "{validation.phone.pattern}")
        String phone,
        @Email(message = "{validation.email.invalid}")
        @Size(max = 120)
        String email,
        @Size(max = 255, message = "{validation.address.max}")
        String address
) {
}
