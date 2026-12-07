package com.school.management.dto.dashboard;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record TeacherDashboardDto(
        Integer classId, String className, long studentsStudying, long male, long female,
        BigDecimal classAverage, long missingScores,
        Map<String, Long> rankingCounts,
        List<SubjectAverage> subjectAverages,
        List<TopStudent> topStudents,
        long feePaidCount, long feeUnpaidCount, BigDecimal feeUnpaidAmount) {

    public record SubjectAverage(Integer subjectId, String subjectName, BigDecimal average) {
    }

    public record TopStudent(Integer studentId, String fullName, BigDecimal average, String ranking) {
    }
}
