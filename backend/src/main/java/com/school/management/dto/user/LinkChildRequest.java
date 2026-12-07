package com.school.management.dto.user;

import com.school.management.entity.Relationship;
import jakarta.validation.constraints.NotNull;

public record LinkChildRequest(@NotNull(message = "Vui lòng chọn học sinh") Integer studentId, Relationship relationship) {
}
