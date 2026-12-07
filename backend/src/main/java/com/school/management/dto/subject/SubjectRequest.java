package com.school.management.dto.subject;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SubjectRequest(
        @NotBlank(message = "Vui lòng nhập mã môn")
        @Pattern(regexp = "^[A-Za-z0-9_]{1,20}$", message = "Mã môn 1-20 ký tự, chỉ gồm chữ không dấu, số, gạch dưới")
        String code,
        @NotBlank(message = "Vui lòng nhập tên môn") @Size(max = 100) String name,
        Boolean active
) {
}
