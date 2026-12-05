package com.school.management.dto.user;

import com.school.management.entity.ParentStudent;
import com.school.management.entity.Relationship;
import com.school.management.entity.Student;

public record ChildDto(Integer studentId, String studentCode, String fullName, String className, Relationship relationship) {

    public static ChildDto from(ParentStudent link) {
        Student s = link.getStudent();
        return new ChildDto(s.getId(), s.getStudentCode(), s.getFullName(),
                s.getSchoolClass() == null ? null : s.getSchoolClass().getName(), link.getRelationship());
    }
}
