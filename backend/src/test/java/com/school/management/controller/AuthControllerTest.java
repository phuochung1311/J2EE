package com.school.management.controller;

import com.school.management.dto.auth.LoginRequest;
import com.school.management.dto.auth.LoginResponse;
import com.school.management.dto.auth.MeResponse;
import com.school.management.dto.user.UserDto;
import com.school.management.entity.AuthProvider;
import com.school.management.entity.RoleCode;
import com.school.management.service.AiCommentService;
import com.school.management.service.AuthService;
import com.school.management.service.PasswordResetService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Đăng nhập, quên mật khẩu, thông tin cá nhân: API công khai và API cần JWT. */
@WebMvcTest(AuthController.class)
class AuthControllerTest extends WebMvcTestBase {

    @MockitoBean
    AuthService authService;

    @MockitoBean
    PasswordResetService passwordResetService;

    @MockitoBean
    AiCommentService aiCommentService;

    @Test
    @DisplayName("GET /api/auth/info công khai, không cần token, Google tắt khi chưa cấu hình")
    void infoIsPublic() throws Exception {
        mvc.perform(get("/api/auth/info"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.semesterName").value("Học kỳ 1 năm học 2025-2026"))
                .andExpect(jsonPath("$.googleLoginEnabled").value(false))
                .andExpect(jsonPath("$.aiEnabled").value(false));
    }

    @Test
    @DisplayName("GET /api/auth/info báo aiEnabled = true khi máy chủ đã có GEMINI_API_KEY")
    void infoAiEnabled() throws Exception {
        when(aiCommentService.isEnabled()).thenReturn(true);

        mvc.perform(get("/api/auth/info")).andExpect(jsonPath("$.aiEnabled").value(true));
    }

    @Test
    @DisplayName("Đăng nhập đúng trả về token và thông tin người dùng")
    void loginSuccess() throws Exception {
        UserDto profile = new UserDto(1, "admin", "admin@example.com", "Quản trị viên", null, null, null, null,
                null, RoleCode.ADMIN, "Quản trị", AuthProvider.LOCAL, true, null);
        when(authService.login(any(LoginRequest.class)))
                .thenReturn(new LoginResponse("jwt-token", 28800, new MeResponse(profile, null, null)));

        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new LoginRequest("admin", "123456"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.expiresIn").value(28800))
                .andExpect(jsonPath("$.user.profile.role").value("ADMIN"));

        verify(authService).login(new LoginRequest("admin", "123456"));
    }

    @Test
    @DisplayName("Đăng nhập thiếu dữ liệu bị chặn bởi @Valid, trả 400 kèm lỗi từng trường")
    void loginValidation() throws Exception {
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"\",\"password\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.username").value("Vui lòng nhập tên đăng nhập hoặc email"))
                .andExpect(jsonPath("$.fieldErrors.password").value("Vui lòng nhập mật khẩu"));

        verifyNoInteractions(authService);
    }

    @Test
    @DisplayName("Sai mật khẩu trả 401 với thông báo tiếng Việt")
    void loginBadCredentials() throws Exception {
        when(authService.login(any())).thenThrow(new BadCredentialsException("bad"));

        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new LoginRequest("admin", "sai"))))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Sai tên đăng nhập hoặc mật khẩu"));
    }

    @Test
    @DisplayName("Tài khoản bị khóa đăng nhập trả 403")
    void loginDisabled() throws Exception {
        when(authService.login(any())).thenThrow(new DisabledException("locked"));

        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(new LoginRequest("gv01", "123456"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.message").value("Tài khoản đã bị khóa"));
    }

    @Test
    @DisplayName("JSON hỏng trả 400 thay vì 500")
    void loginMalformedJson() throws Exception {
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{không phải json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Dữ liệu gửi lên không đúng định dạng"));
    }

    @Test
    @DisplayName("Quên mật khẩu luôn trả cùng một thông báo (không lộ email có tồn tại hay không)")
    void forgotPassword() throws Exception {
        mvc.perform(post("/api/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"khongtontai@example.com\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message", containsString("Nếu email có trong hệ thống")));

        verify(passwordResetService).requestReset("khongtontai@example.com");
    }

    @Test
    @DisplayName("GET /api/auth/me không có token trả 401 JSON")
    void meWithoutToken() throws Exception {
        mvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Bạn chưa đăng nhập hoặc phiên đăng nhập đã hết hạn"));

        verifyNoInteractions(authService);
    }

    @Test
    @DisplayName("Token hết hạn hoặc sai chữ ký bị coi như chưa đăng nhập")
    void meWithInvalidToken() throws Exception {
        mvc.perform(get("/api/auth/me").with(invalidToken()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Tài khoản bị khóa sau khi đăng nhập: token cũ không dùng được nữa")
    void lockedUserTokenRejected() throws Exception {
        mvc.perform(get("/api/auth/me").with(asLockedUser()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("GET /api/auth/me có token hợp lệ, vai trò nào cũng gọi được")
    void meWithToken() throws Exception {
        UserDto profile = new UserDto(3, "ph01", "ph01@example.com", "Phụ huynh", null, null, null, null,
                null, RoleCode.PARENT, "Phụ huynh", AuthProvider.LOCAL, true, null);
        when(authService.me()).thenReturn(new MeResponse(profile, null, null));

        mvc.perform(get("/api/auth/me").with(as(RoleCode.PARENT)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.profile.username").value("ph01"));
    }
}
