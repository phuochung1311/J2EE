package com.school.management.dto.schoolclass;

import jakarta.validation.constraints.*;

public record ClassRequest(
        @NotBlank(message = "Vui lòng nhập tên lớp")
        @Pattern(regexp = "^\\s*1[0-2][A-Za-z]\\d{1,2}\\s*$", message = "Tên lớp có dạng 10A1, 11A2, 12A10...")
        String name,
        @NotNull(message = "Vui lòng chọn khối")
        @Min(value = 10, message = "Khối từ 10 đến 12")
        @Max(value = 12, message = "Khối từ 10 đến 12")
        Integer gradeLevel,
        /** NULL = chưa có GVCN. */
        Integer homeroomTeacherId
) {
}
