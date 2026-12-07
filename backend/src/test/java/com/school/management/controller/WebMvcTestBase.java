package com.school.management.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.school.management.config.AppProperties;
import com.school.management.config.SecurityConfig;
import com.school.management.entity.Role;
import com.school.management.entity.RoleCode;
import com.school.management.entity.User;
import com.school.management.security.GoogleLoginHandler;
import com.school.management.security.JwtService;
import com.school.management.security.UserDetailsServiceImpl;
import com.school.management.security.UserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.Optional;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

/**
 * Nền chung cho các test tầng web (@WebMvcTest).
 * <p>
 * Mỗi lớp con chỉ nạp controller cần test + cấu hình bảo mật thật ({@link SecurityConfig},
 * {@code JwtAuthenticationFilter}); tầng service và repository được thay bằng mock nên test
 * chạy không cần MySQL, Gmail hay VNPay.
 * <p>
 * Token giả: header {@code Authorization: Bearer token-<id>} được {@link JwtService} (mock) đổi
 * thành id tài khoản, rồi {@link UserDetailsServiceImpl} (mock) trả về người dùng có vai trò tương ứng.
 * Nhờ vậy bộ lọc JWT và luật phân quyền trong SecurityConfig vẫn chạy thật.
 */
@Import(SecurityConfig.class)
@EnableConfigurationProperties(AppProperties.class)
@TestPropertySource(properties = {
        // Cố định cấu hình để test không phụ thuộc file backend/.env trên máy
        "app.google-client-id=",
        "app.google-client-secret=",
        "app.frontend-url=http://localhost:5173",
        "app.semester-name=Học kỳ 1 năm học 2025-2026"
})
public abstract class WebMvcTestBase {

    protected static final int ADMIN_ID = 1;
    protected static final int TEACHER_ID = 2;
    protected static final int PARENT_ID = 3;
    protected static final int LOCKED_ID = 9;

    @Autowired
    protected MockMvc mvc;

    @Autowired
    protected ObjectMapper json;

    @MockitoBean
    protected JwtService jwtService;

    @MockitoBean
    protected UserDetailsServiceImpl userDetailsService;

    @MockitoBean
    protected GoogleLoginHandler googleLoginHandler;

    /** Gắn header Bearer cho tài khoản có vai trò cho trước. */
    protected RequestPostProcessor as(RoleCode role) {
        return switch (role) {
            case ADMIN -> bearer(ADMIN_ID, "admin", role, true);
            case TEACHER -> bearer(TEACHER_ID, "gv01", role, true);
            case PARENT -> bearer(PARENT_ID, "ph01", role, true);
        };
    }

    /** Tài khoản đã bị Admin khóa (enabled = false) nhưng vẫn giữ token cũ. */
    protected RequestPostProcessor asLockedUser() {
        return bearer(LOCKED_ID, "bikhoa", RoleCode.ADMIN, false);
    }

    /** Token sai chữ ký hoặc hết hạn: JwtService không đọc được id. */
    protected RequestPostProcessor invalidToken() {
        when(jwtService.parseUserId(anyString())).thenReturn(Optional.empty());
        return req -> {
            req.addHeader(HttpHeaders.AUTHORIZATION, "Bearer token-het-han");
            return req;
        };
    }

    protected static UserPrincipal principal(int id, String username, RoleCode role, boolean enabled) {
        User user = User.builder()
                .id(id)
                .username(username)
                .email(username + "@example.com")
                .passwordHash("$2a$10$hash")
                .fullName("Người dùng " + username)
                .role(Role.builder().id(role.ordinal() + 1).code(role).name(role.name()).build())
                .enabled(enabled)
                .build();
        return new UserPrincipal(user);
    }

    private RequestPostProcessor bearer(int id, String username, RoleCode role, boolean enabled) {
        String token = "token-" + id;
        when(jwtService.parseUserId(token)).thenReturn(Optional.of(id));
        when(userDetailsService.loadById(id)).thenReturn(principal(id, username, role, enabled));
        return req -> {
            req.addHeader(HttpHeaders.AUTHORIZATION, "Bearer " + token);
            return req;
        };
    }
}
