package com.school.management.controller;

import com.school.management.dto.score.ClassSummaryDto;
import com.school.management.dto.score.ScoreSheetDto;
import com.school.management.dto.score.StudentReportDto;
import com.school.management.service.ScoreExportService;
import com.school.management.service.ScoreService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Admin xem bảng điểm mọi lớp (chỉ xem, việc nhập điểm do GVCN). */
@RestController
@RequestMapping("/api/admin/scores")
@RequiredArgsConstructor
public class AdminScoreController {

    private final ScoreService scoreService;
    private final ScoreExportService exportService;

    @GetMapping
    public ScoreSheetDto sheet(@RequestParam Integer classId, @RequestParam Integer subjectId) {
        return scoreService.sheet(classId, subjectId);
    }

    @GetMapping("/summary")
    public ClassSummaryDto summary(@RequestParam Integer classId) {
        return scoreService.summary(classId);
    }

    @GetMapping("/students/{studentId}")
    public StudentReportDto student(@PathVariable Integer studentId) {
        return scoreService.studentReport(studentId);
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export(@RequestParam Integer classId) {
        var file = exportService.export(classId);
        return ExcelResponses.of(file.filename(), file.content());
    }
}
