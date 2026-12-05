package com.school.management.dto.student;

import com.school.management.entity.Student;

/** Dạng rút gọn để chọn học sinh trong ô tìm kiếm. */
public record StudentLookupDto(Integer id, String studentCode, String fullName, String className) {
    public static StudentLookupDto from(Student s) {
        return new StudentLookupDto(s.getId(), s.getStudentCode(), s.getFullName(),
                s.getSchoolClass() == null ? null : s.getSchoolClass().getName());
    }
}
