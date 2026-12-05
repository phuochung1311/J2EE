package com.school.management.dto.fee;

import com.school.management.entity.FeeStatus;
import com.school.management.entity.Student;
import com.school.management.entity.StudentFee;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record StudentFeeDto(Integer id, Integer feeId, String feeName, String feeDescription, LocalDate dueDate,
                            Integer studentId, String studentCode, String studentName, String className,
                            BigDecimal amount, FeeStatus status, LocalDateTime paidAt, String paidMethod) {

    public static StudentFeeDto from(StudentFee sf, String paidMethod) {
        Student s = sf.getStudent();
        var fee = sf.getFee();
        return new StudentFeeDto(sf.getId(), fee.getId(), fee.getName(), fee.getDescription(), fee.getDueDate(),
                s.getId(), s.getStudentCode(), s.getFullName(),
                s.getSchoolClass() == null ? null : s.getSchoolClass().getName(),
                sf.getAmount(), sf.getStatus(), sf.getPaidAt(), paidMethod);
    }
}
