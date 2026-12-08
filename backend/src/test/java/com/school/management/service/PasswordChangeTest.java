package com.school.management.service;

import com.school.management.dto.auth.ChangePasswordRequest;
import com.school.management.dto.auth.ResetPasswordRequest;
import com.school.management.entity.PasswordResetToken;
import com.school.management.entity.Role;
import com.school.management.entity.RoleCode;
import com.school.management.entity.User;
import com.school.management.exception.ApiException;
import com.school.management.repository.PasswordResetTokenRepository;
import com.school.management.repository.SchoolClassRepository;
import com.school.management.repository.UserRepository;
import com.school.management.security.JwtService;
import com.school.management.security.UserPrincipal;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.*;

/** Mật khẩu mới không được trùng mật khẩu đang dùng: cả khi đổi mật khẩu lẫn khi đặt lại qua link email. */
class PasswordChangeTest {

    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final PasswordResetTokenRepository tokenRepository = mock(PasswordResetTokenRepository.class);
    private final MailTemplates mailTemplates = mock(MailTemplates.class);
    private User user;

    @BeforeEach
    void setUp() {
        user = User.builder().id(7).username("phuhuynh").email("ph@example.com").fullName("Phụ Huynh")
                .passwordHash(encoder.encode("matkhau1")).role(Role.builder().code(RoleCode.PARENT).build()).build();
        when(userRepository.findById(7)).thenReturn(Optional.of(user));
    }

    @AfterEach
    void clear() {
        SecurityContextHolder.clearContext();
    }

    private AuthService authService() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(new UserPrincipal(user), null, java.util.List.of()));
        return new AuthService(mock(AuthenticationManager.class), mock(JwtService.class), userRepository,
                mock(SchoolClassRepository.class), encoder);
    }

    private PasswordResetService resetService() {
        return new PasswordResetService(userRepository, tokenRepository, encoder, mailTemplates, mock(MailService.class));
    }

    private PasswordResetToken token() {
        PasswordResetToken t = PasswordResetToken.builder().user(user).token("abc")
                .expiresAt(LocalDateTime.now().plusMinutes(30)).build();
        when(tokenRepository.findByToken("abc")).thenReturn(Optional.of(t));
        return t;
    }

    @Test
    @DisplayName("Đổi mật khẩu: mật khẩu mới trùng mật khẩu hiện tại bị từ chối")
    void changeToSamePassword() {
        assertThatThrownBy(() -> authService().changePassword(new ChangePasswordRequest("matkhau1", "matkhau1")))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getCode()).isEqualTo("auth.samePassword");
        assertThat(encoder.matches("matkhau1", user.getPasswordHash())).isTrue();
    }

    @Test
    @DisplayName("Đổi mật khẩu: mật khẩu mới khác thì đổi được")
    void changeToNewPassword() {
        authService().changePassword(new ChangePasswordRequest("matkhau1", "matkhau2"));

        assertThat(encoder.matches("matkhau2", user.getPasswordHash())).isTrue();
    }

    @Test
    @DisplayName("Đặt lại qua link: trùng mật khẩu đang dùng bị từ chối, link vẫn còn dùng được")
    void resetToSamePassword() {
        PasswordResetToken t = token();

        assertThatThrownBy(() -> resetService().reset(new ResetPasswordRequest("abc", "matkhau1")))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getCode()).isEqualTo("auth.samePassword");
        assertThat(t.isUsable()).isTrue();
    }

    @Test
    @DisplayName("Đặt lại qua link: mật khẩu khác thì đặt được và link hết hiệu lực")
    void resetToNewPassword() {
        PasswordResetToken t = token();

        resetService().reset(new ResetPasswordRequest("abc", "matkhau2"));

        assertThat(encoder.matches("matkhau2", user.getPasswordHash())).isTrue();
        assertThat(t.isUsable()).isFalse();
    }

    @Test
    @DisplayName("Quên mật khẩu: email không có tài khoản thì không tạo link, không gửi mail")
    void unknownEmail() {
        when(userRepository.findByEmailIgnoreCase("khong-co@example.com")).thenReturn(Optional.empty());

        resetService().requestReset("khong-co@example.com");

        verifyNoInteractions(tokenRepository, mailTemplates);
    }

    @Test
    @DisplayName("Quên mật khẩu: email có tài khoản thì lưu link và gửi mail tới đúng chủ email")
    void knownEmail() {
        when(userRepository.findByEmailIgnoreCase("ph@example.com")).thenReturn(Optional.of(user));
        when(mailTemplates.sendResetLink(any(), any(), anyInt())).thenReturn(true);

        resetService().requestReset("ph@example.com");

        verify(tokenRepository).save(any());
        verify(mailTemplates, timeout(2000)).sendResetLink(eq(user), any(), eq(PasswordResetService.EXPIRE_MINUTES));
    }
}
