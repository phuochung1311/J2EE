package com.school.management.controller;

import com.school.management.dto.student.StudentDetailDto;
import com.school.management.dto.student.StudentDto;
import com.school.management.service.ScoreService;
import com.school.management.service.StudentService;
import com.school.management.dto.score.StudentReportDto;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Phụ huynh xem hồ sơ con mình. */
@RestController
@RequestMapping("/api/parent/children")
@RequiredArgsConstructor
public class ParentChildController {

    private final StudentService studentService;
    private final ScoreService scoreService;

    @GetMapping
    public List<StudentDto> children() {
        return studentService.myChildren();
    }

    @GetMapping("/{id}")
    public StudentDetailDto child(@PathVariable Integer id) {
        return studentService.childDetail(id);
    }

    @GetMapping("/{id}/scores")
    public StudentReportDto scores(@PathVariable Integer id) {
        return scoreService.studentReport(studentService.requireMyChild(id).getId());
    }
}
