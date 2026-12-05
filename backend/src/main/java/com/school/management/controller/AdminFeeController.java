package com.school.management.controller;

import com.school.management.dto.fee.*;
import com.school.management.service.FeeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Khoản thu và tình trạng đóng tiền - Admin. */
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminFeeController {

    private final FeeService feeService;

    @GetMapping("/fees")
    public List<FeeDto> list() {
        return feeService.list();
    }

    @PostMapping("/fees")
    @ResponseStatus(HttpStatus.CREATED)
    public FeeDto create(@Valid @RequestBody FeeRequest req) {
        return feeService.create(req);
    }

    @PutMapping("/fees/{id}")
    public FeeDto update(@PathVariable Integer id, @Valid @RequestBody FeeRequest req) {
        return feeService.update(id, req);
    }

    @DeleteMapping("/fees/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        feeService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/fees/{id}/students")
    public List<StudentFeeDto> students(@PathVariable Integer id) {
        return feeService.students(id);
    }

    @PostMapping("/fees/{id}/sync")
    public Map<String, Integer> sync(@PathVariable Integer id) {
        return Map.of("added", feeService.syncStudents(id));
    }

    @PatchMapping("/student-fees/{id}/paid")
    public StudentFeeDto setPaid(@PathVariable Integer id, @Valid @RequestBody PaidStatusRequest req) {
        return feeService.setPaid(id, req.paid());
    }

    @GetMapping("/fees/by-class/{classId}")
    public ClassFeeOverview byClass(@PathVariable Integer classId) {
        return feeService.classOverview(classId);
    }
}
