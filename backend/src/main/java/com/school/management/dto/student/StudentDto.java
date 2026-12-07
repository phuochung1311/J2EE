package com.school.management.dto.student;

import com.school.management.entity.Gender;
import com.school.management.entity.Student;
import com.school.management.entity.StudentStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record StudentDto(
        Integer id,
        String studentCode,
        String fullName,
        Gender gender,
        LocalDate dob,
        String phone,
        String email,
        String address,
        StudentStatus status,
        Integer classId,
        String className,
        LocalDateTime createdAt
) {
    public static StudentDto from(Student s) {
        var c = s.getSchoolClass();
        return new StudentDto(s.getId(), s.getStudentCode(), s.getFullName(), s.getGender(), s.getDob(), s.getPhone(),
                s.getEmail(), s.getAddress(), s.getStatus(), c == null ? null : c.getId(), c == null ? null : c.getName(),
                s.getCreatedAt());
    }
}
