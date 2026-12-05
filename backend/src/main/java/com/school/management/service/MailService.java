package com.school.management.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

/**
 * Gửi email bằng Spring Mail (Gmail SMTP). Nếu chưa cấu hình MAIL_USERNAME thì chỉ ghi log,
 * để ứng dụng vẫn chạy được khi chưa có App Password.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String from;

    public boolean isConfigured() {
        return from != null && !from.isBlank();
    }

    /** Gửi email HTML. Trả về true nếu gửi thành công. */
    public boolean send(String to, String subject, String html) {
        if (!isConfigured()) {
            log.info("[Mail chưa cấu hình] Bỏ qua email tới {}: {}", to, subject);
            return false;
        }
        try {
            var message = mailSender.createMimeMessage();
            var helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(from, "Quản lý học sinh");
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
            return true;
        } catch (Exception e) {
            log.warn("Gửi email tới {} thất bại: {}", to, e.getMessage());
            return false;
        }
    }
}
