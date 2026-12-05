package com.school.management.dto.dashboard;

import com.school.management.dto.payment.PaymentDto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public record AdminDashboardDto(
        long studentsStudying, long studentsTotal, long classes, long classesWithoutTeacher,
        long teachers, long parents,
        BigDecimal feePaidAmount, BigDecimal feeTotalAmount, long feePaidCount, long feeUnpaidCount,
        Map<String, Long> rankingCounts,
        List<ClassAverage> classAverages,
        List<PaymentDto> recentPayments) {

    public record ClassAverage(Integer classId, String className, Integer gradeLevel, BigDecimal average,
                               long studentCount) {
    }
}
