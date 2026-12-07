package com.school.management.service;

import com.school.management.dto.auth.ResetPasswordRequest;
import com.school.management.entity.PasswordResetToken;
import com.school.management.entity.User;
import com.school.management.exception.ApiException;
import com.school.management.repository.PasswordResetTokenRepository;
import com.school.management.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

/**
 * Quên mật khẩu: gửi email chứa link có mã ngẫu nhiên, hiệu lực 30 phút, dùng 1 lần.
 * Luôn trả lời giống nhau dù email có tồn tại hay không để không lộ danh sách tài khoản.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordResetService {

    public static final int EXPIRE_MINUTES = 30;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailTemplates mailTemplates;
    private final MailService mailService;

    @Transactional
    public void requestReset(String email) {
        User user = userRepository.findByEmailIgnoreCase(email.trim()).orElse(null);
        if (user == null || !user.isEnabled()) {
            log.info("Yêu cầu quên mật khẩu cho email không có tài khoản hoạt động: {}", email);
            return;
        }
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tokenRepository.save(PasswordResetToken.builder().user(user).token(token)
                .expiresAt(LocalDateTime.now().plusMinutes(EXPIRE_MINUTES)).build());
        boolean sent = mailTemplates.sendResetLink(user, token, EXPIRE_MINUTES);
        if (!sent && !mailService.isConfigured()) {
            // Chỉ khi chạy thử chưa cấu hình Gmail: in link ra log để vẫn demo được
            log.info("[Mail chưa cấu hình] Link đặt lại mật khẩu cho {}: {}", user.getUsername(),
                    mailTemplates.resetLink(token));
        }
    }

    @Transactional
    public void reset(ResetPasswordRequest req) {
        PasswordResetToken t = tokenRepository.findByToken(req.token())
                .filter(PasswordResetToken::isUsable)
                .orElseThrow(() -> ApiException.badRequest("Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Hãy yêu cầu link mới."));
        User user = t.getUser();
        if (!user.isEnabled()) {
            throw ApiException.forbidden("Tài khoản đã bị khóa");
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
        t.setUsedAt(LocalDateTime.now());
    }
}
