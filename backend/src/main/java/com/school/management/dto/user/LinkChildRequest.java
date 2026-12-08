package com.school.management.dto.user;

import com.school.management.entity.Relationship;
import jakarta.validation.constraints.NotNull;

public record LinkChildRequest(@NotNull(message = "{validation.student.required}") Integer studentId, Relationship relationship) {
}
