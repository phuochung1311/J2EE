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
        @DecimalMin(value = "0", message = "{validation.score.range}")
        @DecimalMax(value = "10", message = "{validation.score.range}")
        @Digits(integer = 2, fraction = 2, message = "{validation.score.digits}")
        BigDecimal value
) {
}
