package com.school.management.dto.student;

import com.school.management.entity.StudentStatus;
import jakarta.validation.constraints.NotNull;

public record StatusUpdateRequest(@NotNull(message = "Vui lòng chọn trạng thái") StudentStatus status) {
}
