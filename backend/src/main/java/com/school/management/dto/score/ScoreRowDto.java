package com.school.management.dto.score;

import com.school.management.entity.ScoreType;
import com.school.management.entity.StudentStatus;

import java.math.BigDecimal;
import java.util.Map;

/** Một dòng trong bảng điểm 1 môn: điểm từng cột và điểm TB môn. */
public record ScoreRowDto(Integer studentId, String studentCode, String fullName, StudentStatus status,
                          Map<ScoreType, BigDecimal> scores, BigDecimal average) {
}
