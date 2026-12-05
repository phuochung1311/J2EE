package com.school.management.dto.fee;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public record FeeRequest(
        @NotBlank(message = "Vui lòng nhập tên khoản thu")
        @Size(max = 150, message = "Tên tối đa 150 ký tự")
        String name,
        @Size(max = 500, message = "Mô tả tối đa 500 ký tự")
        String description,
        @NotNull(message = "Vui lòng nhập số tiền")
        @DecimalMin(value = "1000", message = "Số tiền tối thiểu 1.000 đ")
        @DecimalMax(value = "50000000", message = "Số tiền tối đa 50.000.000 đ")
        @Digits(integer = 12, fraction = 0, message = "Số tiền phải là số nguyên")
        BigDecimal amount,
        LocalDate dueDate,
        /** NULL = toàn trường. Không đổi được sau khi tạo. */
        Integer classId
) {
}
