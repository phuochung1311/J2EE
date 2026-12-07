package com.school.management.controller;

import com.school.management.dto.score.ScoreSheetDto;
import com.school.management.dto.score.StudentReportDto;
import com.school.management.dto.student.StudentDto;
import com.school.management.entity.Student;
import com.school.management.entity.RoleCode;
import com.school.management.entity.SchoolClass;
import com.school.management.exception.ApiException;
import com.school.management.service.AiCommentService;
import com.school.management.service.ScoreExportService;
import com.school.management.service.ScoreMailService;
import com.school.management.service.ScoreService;
import com.school.management.service.StudentService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.http.HttpStatus;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** GVCN nhập điểm: chỉ vai trò TEACHER, và luôn làm việc trên lớp mình chủ nhiệm. */
@WebMvcTest(TeacherScoreController.class)
class TeacherScoreControllerTest extends WebMvcTestBase {

    @MockitoBean
    StudentService studentService;

    @MockitoBean
    ScoreService scoreService;

    @MockitoBean
    ScoreExportService exportService;

    @MockitoBean
    ScoreMailService scoreMailService;

    @MockitoBean
    AiCommentService aiCommentService;

    private void homeroomClass(int id, String name) {
        when(studentService.requireMyClass()).thenReturn(SchoolClass.builder().id(id).name(name).build());
    }

    @Test
    @DisplayName("GVCN xem bảng điểm: controller lấy đúng lớp mình chủ nhiệm, không nhận classId từ client")
    void sheetUsesMyClass() throws Exception {
        homeroomClass(5, "10A1");
        when(scoreService.sheet(5, 1)).thenReturn(new ScoreSheetDto(5, "10A1", 1, "Toán", List.of()));

        mvc.perform(get("/api/teacher/scores").param("subjectId", "1").param("classId", "99")
                        .with(as(RoleCode.TEACHER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.classId").value(5))
                .andExpect(jsonPath("$.className").value("10A1"));

        verify(scoreService).sheet(5, 1);
    }

    @Test
    @DisplayName("Thiếu subjectId trả 400")
    void sheetMissingSubject() throws Exception {
        mvc.perform(get("/api/teacher/scores").with(as(RoleCode.TEACHER)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Thiếu tham số bắt buộc"));
    }

    @Test
    @DisplayName("Giáo viên chưa được phân lớp chủ nhiệm nhận 404 rõ ràng")
    void teacherWithoutClass() throws Exception {
        when(studentService.requireMyClass())
                .thenThrow(ApiException.notFound("Bạn chưa được phân công chủ nhiệm lớp nào"));

        mvc.perform(get("/api/teacher/scores/summary").with(as(RoleCode.TEACHER)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Bạn chưa được phân công chủ nhiệm lớp nào"));
    }

    @Test
    @DisplayName("Xem học sinh lớp khác bị service chặn 403")
    void studentOfOtherClass() throws Exception {
        when(studentService.findInMyClass(42))
                .thenThrow(ApiException.forbidden("Học sinh này không thuộc lớp 10A1 bạn chủ nhiệm"));

        mvc.perform(get("/api/teacher/scores/students/42").with(as(RoleCode.TEACHER)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Học sinh này không thuộc lớp 10A1 bạn chủ nhiệm"));

        verifyNoInteractions(scoreService);
    }

    @Test
    @DisplayName("Admin chỉ xem điểm qua /api/admin/scores, không gọi được API nhập điểm của GVCN")
    void adminCannotUseTeacherApi() throws Exception {
        mvc.perform(get("/api/teacher/scores").param("subjectId", "1").with(as(RoleCode.ADMIN)))
                .andExpect(status().isForbidden());

        verifyNoInteractions(studentService, scoreService);
    }

    @Test
    @DisplayName("Phụ huynh không gửi được email bảng điểm")
    void parentCannotSendEmail() throws Exception {
        mvc.perform(post("/api/teacher/scores/send-email").with(as(RoleCode.PARENT)))
                .andExpect(status().isForbidden());

        verifyNoInteractions(scoreMailService);
    }

    @Test
    @DisplayName("Gửi bảng điểm không kèm body = gửi cả lớp")
    void sendEmailWholeClass() throws Exception {
        when(scoreMailService.sendToParents(isNull(), isNull())).thenReturn(new ScoreMailService.Result(30, 28, 2, 0, 0));

        mvc.perform(post("/api/teacher/scores/send-email").with(as(RoleCode.TEACHER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.students").value(30))
                .andExpect(jsonPath("$.emailsSent").value(28))
                .andExpect(jsonPath("$.noParent").value(2));
    }

    @Test
    @DisplayName("Gửi bảng điểm cho học sinh được chọn, kèm nhận xét GVCN đã sửa (gửi nguyên văn)")
    void sendEmailSelected() throws Exception {
        when(scoreMailService.sendToParents(List.of(7, 8), Map.of(7, "Em học tốt môn Toán."))).thenReturn(new ScoreMailService.Result(2, 2, 0, 0, 1));

        mvc.perform(post("/api/teacher/scores/send-email").with(as(RoleCode.TEACHER))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"studentIds\":[7,8],\"comments\":{\"7\":\"Em học tốt môn Toán.\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.emailsSent").value(2))
                .andExpect(jsonPath("$.comments").value(1));
    }

    @Test
    @DisplayName("Khung gửi email xin nhận xét AI bằng tiếng Việt (lang=vi) dù giao diện đang tiếng Nhật")
    void aiCommentVietnameseForEmail() throws Exception {
        when(studentService.findInMyClass(7)).thenReturn(Student.builder().id(7).build());
        var r = report(7);
        when(scoreService.studentReport(7)).thenReturn(r);
        when(aiCommentService.commentFor(r, TEACHER_ID, false, "vi")).thenReturn(new AiCommentService.AiComment("Em học tốt.", false));

        mvc.perform(post("/api/teacher/scores/students/7/ai-comment").param("lang", "vi")
                        .header("Accept-Language", "ja").with(as(RoleCode.TEACHER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.comment").value("Em học tốt."));
    }

    // ---------- Nhận xét AI (Spring AI) ----------

    private StudentReportDto report(int id) {
        StudentDto st = new StudentDto(id, "HS" + id, "Học sinh " + id, null, null, null, null, null, null, 5, "10A1", null);
        return new StudentReportDto(st, "HK1", List.of(), null, null);
    }

    @Test
    @DisplayName("GVCN tạo nhận xét AI cho học sinh lớp mình")
    void aiCommentForTeacher() throws Exception {
        when(studentService.findInMyClass(7)).thenReturn(Student.builder().id(7).build());
        StudentReportDto r = report(7);
        when(scoreService.studentReport(7)).thenReturn(r);
        when(aiCommentService.commentFor(r, TEACHER_ID, false))
                .thenReturn(new AiCommentService.AiComment("Em học tốt môn Toán.", false));

        mvc.perform(post("/api/teacher/scores/students/7/ai-comment").with(as(RoleCode.TEACHER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.comment").value("Em học tốt môn Toán."))
                .andExpect(jsonPath("$.fromCache").value(false));
    }

    @Test
    @DisplayName("Nút Tạo lại gửi regenerate=true để bỏ qua nhận xét đã lưu tạm")
    void aiCommentRegenerate() throws Exception {
        when(studentService.findInMyClass(7)).thenReturn(Student.builder().id(7).build());
        StudentReportDto r = report(7);
        when(scoreService.studentReport(7)).thenReturn(r);
        when(aiCommentService.commentFor(r, TEACHER_ID, true)).thenReturn(new AiCommentService.AiComment("Mới", false));

        mvc.perform(post("/api/teacher/scores/students/7/ai-comment").param("regenerate", "true").with(as(RoleCode.TEACHER)))
                .andExpect(status().isOk());

        verify(aiCommentService).commentFor(r, TEACHER_ID, true);
    }

    @Test
    @DisplayName("Học sinh lớp khác: bị chặn 403 trước khi gọi AI")
    void aiCommentOtherClass() throws Exception {
        when(studentService.findInMyClass(42)).thenThrow(ApiException.forbidden("Học sinh này không thuộc lớp 10A1 bạn chủ nhiệm"));

        mvc.perform(post("/api/teacher/scores/students/42/ai-comment").with(as(RoleCode.TEACHER)))
                .andExpect(status().isForbidden());

        verifyNoInteractions(aiCommentService);
    }

    @ParameterizedTest(name = "{0} không gọi được API AI")
    @EnumSource(value = RoleCode.class, names = {"ADMIN", "PARENT"})
    @DisplayName("Chỉ GVCN gọi được API AI")
    void aiCommentOnlyTeacher(RoleCode role) throws Exception {
        mvc.perform(post("/api/teacher/scores/students/7/ai-comment").with(as(role)))
                .andExpect(status().isForbidden());

        verifyNoInteractions(aiCommentService);
    }

    @Test
    @DisplayName("Chưa đăng nhập: 401, không gọi AI")
    void aiCommentNeedsLogin() throws Exception {
        mvc.perform(post("/api/teacher/scores/students/7/ai-comment")).andExpect(status().isUnauthorized());
        verifyNoInteractions(aiCommentService);
    }

    @Test
    @DisplayName("Vượt giới hạn tần suất: trả 429 kèm thông báo tiếng Việt")
    void aiCommentRateLimited() throws Exception {
        when(studentService.findInMyClass(7)).thenReturn(Student.builder().id(7).build());
        when(scoreService.studentReport(7)).thenReturn(report(7));
        when(aiCommentService.commentFor(any(), any(), anyBoolean()))
                .thenThrow(new ApiException(HttpStatus.TOO_MANY_REQUESTS, "Bạn tạo nhận xét quá nhanh"));

        mvc.perform(post("/api/teacher/scores/students/7/ai-comment").with(as(RoleCode.TEACHER)))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.message").value("Bạn tạo nhận xét quá nhanh"));
    }
}
