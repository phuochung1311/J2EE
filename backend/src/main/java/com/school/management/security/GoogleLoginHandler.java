package com.school.management.security;

import com.school.management.config.AppProperties;
import com.school.management.entity.User;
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
            fail(response, "Tài khoản Google chưa xác minh email");
            return;
        }
        String error = tx.execute(status -> {
            User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
            if (user == null) {
                return "Email " + email + " chưa được nhà trường cấp tài khoản. Hãy liên hệ quản trị viên.";
            }
            if (!user.isEnabled()) {
                return "Tài khoản đã bị khóa";
            }
            if (user.getGoogleId() == null) {
                user.setGoogleId(sub);
            } else if (!user.getGoogleId().equals(sub)) {
                return "Email này đã liên kết với một tài khoản Google khác";
            }
            if (user.getAvatarUrl() == null && picture != null) {
                user.setAvatarUrl(picture);
            }
            return null;
        });
        if (error != null) {
            fail(response, error);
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
        fail(response, "Đăng nhập Google không thành công, vui lòng thử lại");
    }

    private void fail(HttpServletResponse response, String message) throws IOException {
        response.sendRedirect(UriComponentsBuilder.fromUriString(props.frontendUrl() + "/login")
                .queryParam("error", message).encode().build().toUriString());
    }

    /** Session chỉ dùng tạm cho bước chuyển hướng OAuth2, xong thì hủy (API vẫn stateless bằng JWT). */
    private static void endSession(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }
}
