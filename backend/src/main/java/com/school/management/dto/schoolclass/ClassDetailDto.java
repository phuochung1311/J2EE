package com.school.management.dto.schoolclass;

import com.school.management.dto.student.StudentDto;

import java.util.List;

public record ClassDetailDto(ClassDto schoolClass, List<StudentDto> students) {
}
