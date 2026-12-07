package com.school.management.controller;

import com.school.management.dto.score.*;
import com.school.management.security.CurrentUser;
import com.school.management.service.AiCommentService;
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
    private final AiCommentService aiCommentService;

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

    /**
     * AI (Spring AI + Gemini) viết nhận xét học lực cho 1 học sinh lớp mình.
     * regenerate=true: bỏ qua nhận xét đã lưu tạm, viết lại.
     * lang: vi/en/ja; bỏ trống = theo ngôn ngữ giao diện. Khung gửi email dùng lang=vi (email phụ huynh bằng tiếng Việt).
     */
    @PostMapping("/students/{studentId}/ai-comment")
    public AiCommentService.AiComment aiComment(@PathVariable Integer studentId,
                                                @RequestParam(defaultValue = "false") boolean regenerate,
                                                @RequestParam(required = false) String lang) {
        var report = scoreService.studentReport(studentService.findInMyClass(studentId).getId());
        if (lang == null || lang.isBlank()) {
            return aiCommentService.commentFor(report, CurrentUser.get().getId(), regenerate);
        }
        return aiCommentService.commentFor(report, CurrentUser.get().getId(), regenerate, lang);
    }

    /**
     * Gửi bảng điểm cho phụ huynh. Body rỗng hoặc studentIds rỗng = cả lớp.
     * comments: nhận xét GVCN đã xem và sửa cho từng em (studentId -> nội dung), gửi đúng nguyên văn.
     */
    @PostMapping("/send-email")
    public ScoreMailService.Result sendEmail(@RequestBody(required = false) SendScoresRequest req) {
        return scoreMailService.sendToParents(req == null ? null : req.studentIds(), req == null ? null : req.comments());
    }

    public record SendScoresRequest(java.util.List<Integer> studentIds, java.util.Map<Integer, String> comments) {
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
