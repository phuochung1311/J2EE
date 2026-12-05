package com.school.management.dto.fee;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/** Khoản thu + thống kê đã đóng. classId = null nghĩa là áp dụng toàn trường. */
public record FeeDto(Integer id, String name, String description, BigDecimal amount, LocalDate dueDate,
                     Integer classId, String className, String createdByName, LocalDateTime createdAt,
                     long totalStudents, long paidCount, BigDecimal paidAmount, BigDecimal totalAmount) {
}
