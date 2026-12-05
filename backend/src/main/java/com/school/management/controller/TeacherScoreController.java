package com.school.management.controller;

import com.school.management.dto.score.*;
import com.school.management.service.ScoreExportService;
import com.school.management.service.ScoreMailService;
import com.school.management.service.ScoreService;
import com.school.management.service.StudentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** GVCN nhập điểm tất cả các môn cho lớp mình chủ nhiệm. */
@RestController
@RequestMapping("/api/teacher/scores")
@RequiredArgsConstructor
public class TeacherScoreController {

    private final StudentService studentService;
    private final ScoreService scoreService;
    private final ScoreExportService exportService;
    private final ScoreMailService scoreMailService;

    @GetMapping
    public ScoreSheetDto sheet(@RequestParam Integer subjectId) {
        return scoreService.sheet(myClassId(), subjectId);
    }

    @PutMapping
    public ScoreSheetDto save(@Valid @RequestBody SaveScoresRequest req) {
        return scoreService.save(myClassId(), req);
    }

    @GetMapping("/summary")
    public ClassSummaryDto summary() {
        return scoreService.summary(myClassId());
    }

    @GetMapping("/students/{studentId}")
    public StudentReportDto student(@PathVariable Integer studentId) {
        return scoreService.studentReport(studentService.findInMyClass(studentId).getId());
    }

    /** Gửi bảng điểm cho phụ huynh. Body rỗng hoặc studentIds rỗng = cả lớp. */
    @PostMapping("/send-email")
    public ScoreMailService.Result sendEmail(@RequestBody(required = false) SendScoresRequest req) {
        return scoreMailService.sendToParents(req == null ? null : req.studentIds());
    }

    public record SendScoresRequest(java.util.List<Integer> studentIds) {
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export() {
        var file = exportService.export(myClassId());
        return ExcelResponses.of(file.filename(), file.content());
    }

    private Integer myClassId() {
        return studentService.requireMyClass().getId();
    }
}
