package com.school.management.dto.payment;

import com.school.management.entity.Payment;
import com.school.management.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentDto(Integer id, String orderId, BigDecimal amount, String method, PaymentStatus status,
                         String transId, Integer resultCode, String message, LocalDateTime createdAt,
                         LocalDateTime paidAt, Integer studentFeeId, String feeName, String studentCode,
                         String studentName, String className, String payerName) {

    public static PaymentDto from(Payment p) {
        var sf = p.getStudentFee();
        var s = sf.getStudent();
        return new PaymentDto(p.getId(), p.getOrderId(), p.getAmount(), p.getMethod(), p.getStatus(), p.getTransId(),
                p.getResultCode(), p.getMessage(), p.getCreatedAt(), p.getPaidAt(), sf.getId(), sf.getFee().getName(),
                s.getStudentCode(), s.getFullName(), s.getSchoolClass() == null ? null : s.getSchoolClass().getName(),
                p.getPayer() == null ? null : p.getPayer().getFullName());
    }
}
