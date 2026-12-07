package com.school.management.controller;

import com.school.management.dto.auth.LoginRequest;
import com.school.management.entity.RoleCode;
import com.school.management.exception.ApiException;
import com.school.management.service.AiCommentService;
import com.school.management.service.AuthService;
import com.school.management.service.PasswordResetService;
import com.school.management.service.SubjectService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Đa ngôn ngữ: thông báo lỗi trả về theo header Accept-Language mà frontend gửi (vi mặc định, en, ja). */
@WebMvcTest({AuthController.class, SubjectController.class})
class I18nWebTest extends WebMvcTestBase {

    @MockitoBean
    AuthService authService;
    @MockitoBean
    PasswordResetService passwordResetService;
    @MockitoBean
    AiCommentService aiCommentService;
    @MockitoBean
    SubjectService subjectService;

    @ParameterizedTest(name = "Accept-Language: {0}")
    @CsvSource(delimiter = '|', value = {
            "''|Sai tên đăng nhập hoặc mật khẩu",
            "vi|Sai tên đăng nhập hoặc mật khẩu",
            "en|Incorrect username or password",
            "en-US,en;q=0.9|Incorrect username or password",
            "ja|ユーザー名またはパスワードが正しくありません",
            "fr|Sai tên đăng nhập hoặc mật khẩu",
    })
    @DisplayName("Sai mật khẩu: thông báo theo ngôn ngữ, ngôn ngữ lạ hoặc không có header thì tiếng Việt")
    void badCredentials(String lang, String expected) throws Exception {
        when(authService.login(any())).thenThrow(new BadCredentialsException("bad"));
        var req = post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(new LoginRequest("admin", "sai")));
        if (!lang.isEmpty()) {
            req.header(HttpHeaders.ACCEPT_LANGUAGE, lang);
        }
        mvc.perform(req).andExpect(status().isUnauthorized()).andExpect(jsonPath("$.message").value(expected));
    }

    @Test
    @DisplayName("Lỗi @Valid trong DTO được dịch (tiếng Anh, tiếng Nhật)")
    void validationMessages() throws Exception {
        mvc.perform(post("/api/auth/login").header(HttpHeaders.ACCEPT_LANGUAGE, "en")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"username\":\"\",\"password\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.username").value("Please enter your username or email"))
                .andExpect(jsonPath("$.fieldErrors.password").value("Please enter a password"));

        mvc.perform(post("/api/auth/login").header(HttpHeaders.ACCEPT_LANGUAGE, "ja")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"username\":\"\",\"password\":\"\"}"))
                .andExpect(jsonPath("$.fieldErrors.username").value("ユーザー名またはメールアドレスを入力してください"));
    }

    @Test
    @DisplayName("Lỗi nghiệp vụ (ApiException có tham số) được dịch")
    void businessErrorWithArgs() throws Exception {
        doThrow(ApiException.conflict("subject.hasScores", "Toán")).when(subjectService).delete(1);

        mvc.perform(delete("/api/admin/subjects/1").with(as(RoleCode.ADMIN)).header(HttpHeaders.ACCEPT_LANGUAGE, "en"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Subject 'Toán' already has grades, so it cannot be deleted. Set it to 'Inactive' instead."));

        mvc.perform(delete("/api/admin/subjects/1").with(as(RoleCode.ADMIN)).header(HttpHeaders.ACCEPT_LANGUAGE, "ja"))
                .andExpect(jsonPath("$.message").value("科目「Toán」には成績があるため削除できません。「休止」に変更してください。"));
    }

    @Test
    @DisplayName("Lỗi 401 / 403 của Spring Security cũng được dịch")
    void securityErrors() throws Exception {
        mvc.perform(get("/api/subjects").header(HttpHeaders.ACCEPT_LANGUAGE, "en"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("You are not signed in or your session has expired"));

        mvc.perform(get("/api/admin/subjects").with(as(RoleCode.TEACHER)).header(HttpHeaders.ACCEPT_LANGUAGE, "ja"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("この機能にアクセスする権限がありません"));
    }

    @Test
    @DisplayName("Quên mật khẩu: câu thông báo theo ngôn ngữ, có số phút hiệu lực")
    void forgotPasswordMessage() throws Exception {
        mvc.perform(post("/api/auth/forgot-password").header(HttpHeaders.ACCEPT_LANGUAGE, "en")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"a@example.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value(containsString("valid for " + PasswordResetService.EXPIRE_MINUTES + " minutes")));
    }
}
