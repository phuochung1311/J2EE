package com.school.management.dto.student;

import java.util.List;

/** Hồ sơ đầy đủ: thông tin học sinh, GVCN và phụ huynh. */
public record StudentDetailDto(StudentDto student, String homeroomTeacherName, String homeroomTeacherPhone,
                               List<ParentInfoDto> parents) {
}
