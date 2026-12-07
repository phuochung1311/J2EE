package com.school.management.dto.score;

import com.school.management.dto.subject.SubjectDto;
import com.school.management.entity.StudentStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/** Bảng tổng hợp cả lớp: điểm TB từng môn, TB học kỳ, xếp loại. */
public record ClassSummaryDto(Integer classId, String className, List<SubjectDto> subjects, List<Row> rows,
                              Map<String, Long> rankingCounts) {

    /** averages: subjectId -> điểm TB môn. ranking = null khi chưa đủ điểm các môn. */
    public record Row(Integer studentId, String studentCode, String fullName, StudentStatus status,
                      Map<Integer, BigDecimal> averages, BigDecimal semesterAverage, String ranking,
                      int missingSubjects) {
    }
}
