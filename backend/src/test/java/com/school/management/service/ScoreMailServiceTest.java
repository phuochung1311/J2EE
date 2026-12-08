package com.school.management.service;

import com.school.management.dto.score.StudentReportDto;
import com.school.management.entity.ParentStudent;
import com.school.management.entity.Role;
import com.school.management.entity.RoleCode;
import com.school.management.entity.SchoolClass;
import com.school.management.entity.Student;
import com.school.management.entity.StudentStatus;
import com.school.management.entity.User;
import com.school.management.exception.ApiException;
import com.school.management.repository.ParentStudentRepository;
import com.school.management.repository.UserRepository;
import com.school.management.security.UserPrincipal;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.*;

/** Gửi bảng điểm: nhận xét GVCN đã xem và sửa được gửi nguyên văn, không gọi AI lúc gửi. */
class ScoreMailServiceTest {

    private final StudentService studentService = mock(StudentService.class);
    private final ScoreService scoreService = mock(ScoreService.class);
    private final ParentStudentRepository links = mock(ParentStudentRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final MailService mailService = mock(MailService.class);
    private final MailTemplates mailTemplates = mock(MailTemplates.class);
    private ScoreMailService service;
    private User parent;

    private static Student student(int id, String name) {
        return Student.builder().id(id).fullName(name).status(StudentStatus.STUDYING).build();
    }

    @BeforeEach
    void setUp() {
        User teacher = User.builder().id(2).username("gv01").fullName("Cô Lan")
                .role(Role.builder().code(RoleCode.TEACHER).build()).build();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(new UserPrincipal(teacher), null, List.of()));
        when(userRepository.findById(2)).thenReturn(Optional.of(teacher));
        when(mailService.isConfigured()).thenReturn(true);
        when(studentService.requireMyClass()).thenReturn(SchoolClass.builder().id(1).name("10A1").build());
        when(scoreService.students(1)).thenReturn(List.of(student(7, "An"), student(8, "Bình")));
        parent = User.builder().id(3).fullName("Phụ huynh").email("ph@example.com").build();
        when(links.findByStudent_Id(anyInt())).thenAnswer(i -> List.of(ParentStudent.builder().parent(parent).build()));
        when(scoreService.studentReport(anyInt())).thenAnswer(i -> mock(StudentReportDto.class));
        when(mailTemplates.sendScoreReport(any(), any(), anyString(), any())).thenReturn(true);
        service = new ScoreMailService(studentService, scoreService, links, userRepository, mailService, mailTemplates);
    }

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    @Test
    @DisplayName("Gửi đúng nhận xét GV đã sửa; em để trống thì email không có phần nhận xét")
    void sendsEditedComments() {
        Map<Integer, String> comments = new HashMap<>();
        comments.put(7, "  Em học tốt.\r\nCần cố gắng môn Văn.  ");
        comments.put(8, "   ");

        var r = service.sendToParents(null, comments);

        verify(mailTemplates).sendScoreReport(eq(parent), any(), eq("Cô Lan"), eq("Em học tốt.\nCần cố gắng môn Văn."));
        verify(mailTemplates).sendScoreReport(eq(parent), any(), eq("Cô Lan"), isNull());
        assertThat(r.emailsSent()).isEqualTo(2);
        assertThat(r.comments()).isEqualTo(1);
    }

    @Test
    @DisplayName("Nhận xét quá dài bị chặn (báo tên học sinh), không gửi email nào")
    void tooLong() {
        Map<Integer, String> comments = Map.of(8, "a".repeat(ScoreMailService.MAX_COMMENT + 1));

        assertThatThrownBy(() -> service.sendToParents(null, comments))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Bình");
        verifyNoInteractions(mailTemplates);
    }

    @Test
    @DisplayName("Email: nhận xét được escape HTML, giữ xuống dòng, không còn dòng 'do AI gợi ý'")
    void commentBlockSafe() {
        String html = MailTemplates.commentBlock("Em <b>gioi</b> & cham\nCo len <script>x</script>");

        assertThat(html).contains("Em &lt;b&gt;gioi&lt;/b&gt; &amp; cham<br>Co len &lt;script&gt;")
                .doesNotContain("<script>").doesNotContain("Gemini").doesNotContain("AI");
        assertThat(MailTemplates.commentBlock("  ")).isEmpty();
        assertThat(MailTemplates.commentBlock(null)).isEmpty();
    }
}
