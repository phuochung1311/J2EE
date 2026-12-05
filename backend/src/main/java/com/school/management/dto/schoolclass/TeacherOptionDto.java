package com.school.management.dto.schoolclass;

/** Giáo viên để chọn làm GVCN; className != null nghĩa là đang chủ nhiệm lớp khác. */
public record TeacherOptionDto(Integer id, String fullName, String email, Integer classId, String className) {
}
