package com.school.management.service;

import com.school.management.entity.Student;
import com.school.management.entity.StudentStatus;
import com.school.management.entity.User;
import com.school.management.exception.ApiException;
import com.school.management.repository.ParentStudentRepository;
import com.school.management.repository.UserRepository;
import com.school.management.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

/** GVCN gửi bảng điểm học kỳ qua email cho phụ huynh của học sinh lớp mình. */
@Service
@RequiredArgsConstructor
public class ScoreMailService {

    /** aiComments: số học sinh có nhận xét AI trong email; aiMissing: số em muốn kèm nhưng AI không tạo được. */
    public record Result(int students, int emailsSent, int noParent, int failed, int aiComments, int aiMissing) {
    }

    private final StudentService studentService;
    private final ScoreService scoreService;
    private final ParentStudentRepository parentStudentRepository;
    private final UserRepository userRepository;
    private final MailService mailService;
    private final MailTemplates mailTemplates;
    private final AiCommentService aiCommentService;

    /** studentIds rỗng = cả lớp (chỉ học sinh đang học). includeAiComment: chèn nhận xét AI (lỗi thì bỏ qua). */
    @Transactional(readOnly = true)
    public Result sendToParents(List<Integer> studentIds, boolean includeAiComment) {
        if (!mailService.isConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Máy chủ chưa cấu hình Gmail (MAIL_USERNAME / MAIL_PASSWORD trong .env) nên chưa gửi được email");
        }
        var myClass = studentService.requireMyClass();
        Set<Integer> wanted = studentIds == null ? Set.of() : Set.copyOf(studentIds);
        List<Student> students = scoreService.students(myClass.getId()).stream()
                .filter(s -> s.getStatus() == StudentStatus.STUDYING)
                .filter(s -> wanted.isEmpty() || wanted.contains(s.getId()))
                .toList();
        String teacherName = userRepository.findById(CurrentUser.get().getId()).map(User::getFullName).orElse("");
        Integer userId = CurrentUser.get().getId();
        boolean useAi = includeAiComment && aiCommentService.isEnabled();
        int sent = 0, noParent = 0, failed = 0, aiComments = 0, aiMissing = 0;
        for (Student s : students) {
            var links = parentStudentRepository.findByStudent_Id(s.getId());
            if (links.isEmpty()) {
                noParent++;
                continue;
            }
            var report = scoreService.studentReport(s.getId());
            String comment = null;
            if (useAi) {
                comment = aiCommentService.tryCommentFor(report, userId).orElse(null);
                if (comment == null) {
                    aiMissing++;
                } else {
                    aiComments++;
                }
            }
            for (var link : links) {
                if (mailTemplates.sendScoreReport(link.getParent(), report, teacherName, comment)) {
                    sent++;
                } else {
                    failed++;
                }
            }
        }
        return new Result(students.size(), sent, noParent, failed, aiComments, aiMissing);
    }
}
