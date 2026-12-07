package com.school.management.controller;

import com.school.management.dto.subject.SubjectDto;
import com.school.management.dto.subject.SubjectRequest;
import com.school.management.entity.RoleCode;
import com.school.management.exception.ApiException;
import com.school.management.service.SubjectService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.List;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Môn học: kiểm tra luật phân quyền theo đường dẫn (/api/admin/** chỉ ADMIN) và CRUD. */
@WebMvcTest(SubjectController.class)
class SubjectControllerTest extends WebMvcTestBase {

    @MockitoBean
    SubjectService subjectService;

    private static final SubjectDto TOAN = new SubjectDto(1, "TOAN", "Toán", true);

    @ParameterizedTest(name = "{0} xem được danh sách môn đang dạy")
    @EnumSource(RoleCode.class)
    @DisplayName("GET /api/subjects: mọi vai trò đã đăng nhập đều xem được")
    void activeSubjectsForEveryRole(RoleCode role) throws Exception {
        when(subjectService.findAll(true)).thenReturn(List.of(TOAN));

        mvc.perform(get("/api/subjects").with(as(role)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].code").value("TOAN"));
    }

    @Test
    @DisplayName("GET /api/subjects: chưa đăng nhập bị chặn 401")
    void activeSubjectsNeedLogin() throws Exception {
        mvc.perform(get("/api/subjects")).andExpect(status().isUnauthorized());
    }

    @ParameterizedTest(name = "{0} không vào được trang quản lý môn học")
    @EnumSource(value = RoleCode.class, names = {"TEACHER", "PARENT"})
    @DisplayName("GET /api/admin/subjects: GVCN và phụ huynh bị chặn 403")
    void adminSubjectsForbiddenForOthers(RoleCode role) throws Exception {
        mvc.perform(get("/api/admin/subjects").with(as(role)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Bạn không có quyền truy cập chức năng này"));

        verifyNoInteractions(subjectService);
    }

    @Test
    @DisplayName("GET /api/admin/subjects: Admin xem được cả môn đã ngừng dạy")
    void adminSubjectsForAdmin() throws Exception {
        when(subjectService.findAll(false)).thenReturn(List.of(TOAN, new SubjectDto(2, "TIN", "Tin học", false)));

        mvc.perform(get("/api/admin/subjects").with(as(RoleCode.ADMIN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[1].active").value(false));
    }

    @Test
    @DisplayName("POST /api/admin/subjects: tạo môn trả 201")
    void createSubject() throws Exception {
        when(subjectService.create(any())).thenReturn(TOAN);

        mvc.perform(post("/api/admin/subjects").with(as(RoleCode.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new SubjectRequest("TOAN", "Toán", true))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    @DisplayName("POST /api/admin/subjects: mã môn có dấu cách bị từ chối 400")
    void createSubjectInvalidCode() throws Exception {
        mvc.perform(post("/api/admin/subjects").with(as(RoleCode.ADMIN))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new SubjectRequest("TOAN HOC", "Toán", true))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.code").exists());

        verifyNoInteractions(subjectService);
    }

    @Test
    @DisplayName("POST /api/admin/subjects: GVCN không tạo được môn")
    void createSubjectForbiddenForTeacher() throws Exception {
        mvc.perform(post("/api/admin/subjects").with(as(RoleCode.TEACHER))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new SubjectRequest("TOAN", "Toán", true))))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("DELETE /api/admin/subjects/{id}: môn đã có điểm thì service báo 409, controller trả nguyên thông báo")
    void deleteSubjectWithScores() throws Exception {
        doThrow(ApiException.conflict("Môn Toán đã có điểm, không thể xóa")).when(subjectService).delete(1);

        mvc.perform(delete("/api/admin/subjects/1").with(as(RoleCode.ADMIN)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Môn Toán đã có điểm, không thể xóa"));
    }

    @Test
    @DisplayName("DELETE /api/admin/subjects/{id}: xóa thành công trả 204")
    void deleteSubject() throws Exception {
        mvc.perform(delete("/api/admin/subjects/2").with(as(RoleCode.ADMIN)))
                .andExpect(status().isNoContent());

        verify(subjectService).delete(2);
    }

    @Test
    @DisplayName("Id không phải số trả 400")
    void deleteSubjectBadId() throws Exception {
        mvc.perform(delete("/api/admin/subjects/abc").with(as(RoleCode.ADMIN)))
                .andExpect(status().isBadRequest());
    }
}
