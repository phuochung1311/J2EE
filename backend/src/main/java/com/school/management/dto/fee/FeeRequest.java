package com.school.management.dto.fee;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

public record FeeRequest(
        @NotBlank(message = "{validation.feeName.required}")
        @Size(max = 150, message = "{validation.feeName.max}")
        String name,
        @Size(max = 500, message = "{validation.description.max}")
        String description,
        @NotNull(message = "{validation.amount.required}")
        @DecimalMin(value = "1000", message = "{validation.amount.min}")
        @DecimalMax(value = "50000000", message = "{validation.amount.max}")
        @Digits(integer = 12, fraction = 0, message = "{validation.amount.integer}")
        BigDecimal amount,
        LocalDate dueDate,
        /** NULL = toàn trường. Không đổi được sau khi tạo. */
        Integer classId
) {
}
