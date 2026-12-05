package com.school.management.dto.score;

import com.school.management.dto.student.StudentDto;
import com.school.management.entity.ScoreType;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** Kết quả học tập của 1 học sinh (phụ huynh xem, gửi email). */
public record StudentReportDto(StudentDto student, String semesterName, List<SubjectResult> subjects,
                               BigDecimal semesterAverage, String ranking) {

    public record SubjectResult(Integer subjectId, String subjectName, Map<ScoreType, BigDecimal> scores,
                                BigDecimal average) {
    }
}
