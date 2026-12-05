package com.school.management.dto.subject;

import com.school.management.entity.Subject;

public record SubjectDto(Integer id, String code, String name, boolean active) {
    public static SubjectDto from(Subject s) {
        return new SubjectDto(s.getId(), s.getCode(), s.getName(), s.isActive());
    }
}
