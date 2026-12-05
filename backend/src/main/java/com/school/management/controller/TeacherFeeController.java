package com.school.management.controller;

import com.school.management.dto.fee.ClassFeeOverview;
import com.school.management.service.FeeService;
import com.school.management.service.StudentService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** GVCN theo dõi tình trạng đóng tiền của lớp mình (chỉ xem). */
@RestController
@RequiredArgsConstructor
public class TeacherFeeController {

    private final FeeService feeService;
    private final StudentService studentService;

    @GetMapping("/api/teacher/fees")
    public ClassFeeOverview myClassFees() {
        return feeService.classOverview(studentService.requireMyClass().getId());
    }
}
