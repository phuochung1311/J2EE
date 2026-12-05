package com.school.management.controller;

import com.school.management.dto.fee.StudentFeeDto;
import com.school.management.service.FeeService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Phụ huynh xem các khoản phí của con. */
@RestController
@RequiredArgsConstructor
public class ParentFeeController {

    private final FeeService feeService;

    @GetMapping("/api/parent/fees")
    public List<StudentFeeDto> fees() {
        return feeService.myChildrenFees();
    }
}
