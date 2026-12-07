package com.school.management.security;

import com.school.management.config.AppProperties;
import com.school.management.entity.User;
import com.school.management.i18n.Messages;
import com.school.management.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;

/**
 * Đăng nhập Google: Google xác thực xong -> tìm tài khoản có cùng email (do Admin tạo trước) ->
 * cấp JWT như đăng nhập mật khẩu và chuyển về frontend /oauth2/callback#token=...
 * Email chưa có tài khoản thì không tự tạo, vì vai trò do nhà trường cấp.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class GoogleLoginHandler implements AuthenticationSuccessHandler, AuthenticationFailureHandler {

    private final UserRepository userRepository;
    private final UserDetailsServiceImpl userDetailsService;
    private final JwtService jwtService;
    private final AppProperties props;
    private final TransactionTemplate tx;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException {
        endSession(request);
        OAuth2User google = (OAuth2User) authentication.getPrincipal();
        String email = google.getAttribute("email");
        Boolean verified = google.getAttribute("email_verified");
        String sub = google.getAttribute("sub");
        String picture = google.getAttribute("picture");
        if (email == null || Boolean.FALSE.equals(verified)) {
            fail(response, "unverified", null);
            return;
        }
        String error = tx.execute(status -> {
            User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
            if (user == null) {
                return "noAccount";
            }
            if (!user.isEnabled()) {
                return "locked";
            }
            if (user.getGoogleId() == null) {
                user.setGoogleId(sub);
            } else if (!user.getGoogleId().equals(sub)) {
                return "otherGoogle";
            }
            if (user.getAvatarUrl() == null && picture != null) {
                user.setAvatarUrl(picture);
            }
            return null;
        });
        if (error != null) {
            fail(response, error, email);
            return;
        }
        User user = userRepository.findByEmailIgnoreCase(email).orElseThrow();
        UserPrincipal principal = userDetailsService.loadById(user.getId());
        String token = jwtService.generateToken(principal);
        log.info("Đăng nhập Google thành công: {}", user.getUsername());
        response.sendRedirect(props.frontendUrl() + "/oauth2/callback#token=" + token);
    }

    @Override
    public void onAuthenticationFailure(HttpServletRequest request, HttpServletResponse response,
                                        AuthenticationException exception) throws IOException {
        endSession(request);
        log.warn("Đăng nhập Google thất bại: {}", exception.getMessage());
        fail(response, "failed", null);
    }

    /**
     * Chuyển về trang đăng nhập kèm mã lỗi. Frontend dịch errorCode theo ngôn ngữ đang chọn
     * (trình duyệt tự chuyển hướng nên không có header Accept-Language của ứng dụng); error là câu tiếng Việt dự phòng.
     */
    private void fail(HttpServletResponse response, String code, String email) throws IOException {
        String messageCode = "locked".equals(code) ? "error.accountLocked" : "auth.google." + code;
        var uri = UriComponentsBuilder.fromUriString(props.frontendUrl() + "/login")
                .queryParam("errorCode", code)
                .queryParam("error", Messages.vi(messageCode, email));
        if (email != null && "noAccount".equals(code)) {
            uri.queryParam("email", email);
        }
        response.sendRedirect(uri.encode().build().toUriString());
    }

    /** Session chỉ dùng tạm cho bước chuyển hướng OAuth2, xong thì hủy (API vẫn stateless bằng JWT). */
    private static void endSession(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }
}
