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

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** GVCN gửi bảng điểm học kỳ qua email cho phụ huynh của học sinh lớp mình. */
@Service
@RequiredArgsConstructor
public class ScoreMailService {

    /** comments: số học sinh có phần nhận xét của GVCN trong email. */
    public record Result(int students, int emailsSent, int noParent, int failed, int comments) {
    }

    /** Độ dài tối đa của 1 nhận xét (bằng giới hạn nhận xét AI). */
    public static final int MAX_COMMENT = AiCommentService.MAX_LENGTH;

    private final StudentService studentService;
    private final ScoreService scoreService;
    private final ParentStudentRepository parentStudentRepository;
    private final UserRepository userRepository;
    private final MailService mailService;
    private final MailTemplates mailTemplates;

    /**
     * studentIds rỗng = cả lớp (chỉ học sinh đang học).
     * comments: studentId -> nhận xét GVCN đã xem và sửa (thường do AI gợi ý bằng tiếng Việt). Gửi đúng nội dung này,
     * không gọi AI ở đây. Em nào không có hoặc để trống thì email không có phần nhận xét.
     */
    @Transactional(readOnly = true)
    public Result sendToParents(List<Integer> studentIds, Map<Integer, String> comments) {
        if (!mailService.isConfigured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "mail.notConfigured");
        }
        var myClass = studentService.requireMyClass();
        Set<Integer> wanted = studentIds == null ? Set.of() : Set.copyOf(studentIds);
        List<Student> students = scoreService.students(myClass.getId()).stream()
                .filter(s -> s.getStatus() == StudentStatus.STUDYING)
                .filter(s -> wanted.isEmpty() || wanted.contains(s.getId()))
                .toList();
        Map<Integer, String> cleaned = cleanComments(comments, students);
        String teacherName = userRepository.findById(CurrentUser.get().getId()).map(User::getFullName).orElse("");
        int sent = 0, noParent = 0, failed = 0, withComment = 0;
        for (Student s : students) {
            var links = parentStudentRepository.findByStudent_Id(s.getId());
            if (links.isEmpty()) {
                noParent++;
                continue;
            }
            var report = scoreService.studentReport(s.getId());
            String comment = cleaned.get(s.getId());
            if (comment != null) {
                withComment++;
            }
            for (var link : links) {
                if (mailTemplates.sendScoreReport(link.getParent(), report, teacherName, comment)) {
                    sent++;
                } else {
                    failed++;
                }
            }
        }
        return new Result(students.size(), sent, noParent, failed, withComment);
    }

    /** Bỏ khoảng trắng thừa, bỏ nhận xét trống, chặn nhận xét quá dài (báo tên học sinh để GV sửa). */
    private static Map<Integer, String> cleanComments(Map<Integer, String> comments, List<Student> students) {
        Map<Integer, String> result = new HashMap<>();
        if (comments == null) {
            return result;
        }
        for (Student s : students) {
            String c = comments.get(s.getId());
            if (c == null || c.isBlank()) {
                continue;
            }
            c = c.strip().replace("\r\n", "\n");
            if (c.length() > MAX_COMMENT) {
                throw ApiException.badRequest("mail.commentTooLong", s.getFullName(), MAX_COMMENT);
            }
            result.put(s.getId(), c);
        }
        return result;
    }
}
