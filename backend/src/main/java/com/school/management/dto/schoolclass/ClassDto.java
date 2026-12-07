package com.school.management.dto.schoolclass;

import com.school.management.entity.SchoolClass;
import com.school.management.entity.User;

/** studentCount = số học sinh đang học (STUDYING) trong lớp. */
public record ClassDto(Integer id, String name, Integer gradeLevel, Integer teacherId, String teacherName,
                       String teacherEmail, String teacherPhone, long studentCount) {
    public static ClassDto from(SchoolClass c, long studentCount) {
        User t = c.getHomeroomTeacher();
        return new ClassDto(c.getId(), c.getName(), c.getGradeLevel(), t == null ? null : t.getId(),
                t == null ? null : t.getFullName(), t == null ? null : t.getEmail(), t == null ? null : t.getPhone(),
                studentCount);
    }
}
