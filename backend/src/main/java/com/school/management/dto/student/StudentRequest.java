package com.school.management.dto.student;

import com.school.management.entity.Gender;
import com.school.management.entity.StudentStatus;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

/** Thêm / sửa hồ sơ học sinh. Bỏ trống mã thì hệ thống tự sinh dạng HS0001. */
public record StudentRequest(
        @Pattern(regexp = "^$|^[A-Za-z0-9]{3,20}$", message = "{validation.studentCode.pattern}")
        String studentCode,
        @NotBlank(message = "{validation.fullName.required}")
        @Size(max = 100, message = "{validation.fullName.max}")
        String fullName,
        Gender gender,
        @Past(message = "{validation.dob.past}")
        LocalDate dob,
        @Pattern(regexp = "^$|^0\\d{9,10}$", message = "{validation.phone.pattern}")
        String phone,
        @Email(message = "{validation.email.invalid}")
        @Size(max = 120)
        String email,
        @Size(max = 255, message = "{validation.address.max}")
        String address,
        StudentStatus status,
        Integer classId
) {
}
