package com.school.management.dto.score;

import com.school.management.entity.ScoreType;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

/** value = null nghĩa là xóa điểm của cột đó. */
public record ScoreEntry(
        @NotNull Integer studentId,
        @NotNull ScoreType scoreType,
        @DecimalMin(value = "0", message = "Điểm phải từ 0 đến 10")
        @DecimalMax(value = "10", message = "Điểm phải từ 0 đến 10")
        @Digits(integer = 2, fraction = 2, message = "Điểm tối đa 2 chữ số thập phân")
        BigDecimal value
) {
}
