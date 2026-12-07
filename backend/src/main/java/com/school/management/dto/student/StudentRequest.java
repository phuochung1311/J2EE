package com.school.management.dto.student;

import com.school.management.entity.Gender;
import com.school.management.entity.StudentStatus;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

/** Thêm / sửa hồ sơ học sinh. Bỏ trống mã thì hệ thống tự sinh dạng HS0001. */
public record StudentRequest(
        @Pattern(regexp = "^$|^[A-Za-z0-9]{3,20}$", message = "Mã học sinh chỉ gồm chữ và số, 3-20 ký tự")
        String studentCode,
        @NotBlank(message = "Vui lòng nhập họ tên")
        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        String fullName,
        Gender gender,
        @Past(message = "Ngày sinh phải trước hôm nay")
        LocalDate dob,
        @Pattern(regexp = "^$|^0\\d{9,10}$", message = "Số điện thoại phải bắt đầu bằng 0 và có 10-11 chữ số")
        String phone,
        @Email(message = "Email không hợp lệ")
        @Size(max = 120)
        String email,
        @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
        String address,
        StudentStatus status,
        Integer classId
) {
}
