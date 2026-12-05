package com.school.management.dto.schoolclass;

import jakarta.validation.constraints.NotEmpty;

import java.util.List;

/** Danh sách học sinh chuyển vào lớp (học sinh đang ở lớp khác sẽ được chuyển sang). */
public record AssignStudentsRequest(@NotEmpty(message = "Vui lòng chọn ít nhất 1 học sinh") List<Integer> studentIds) {
}
