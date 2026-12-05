package com.school.management.config;

import com.school.management.entity.User;
import com.school.management.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Đặt mật khẩu ban đầu cho các tài khoản chưa có mật khẩu.
 * seed.sql chỉ nạp thông tin tài khoản (password_hash = NULL); khi backend khởi động,
 * class này mã hóa mật khẩu mặc định bằng BCrypt (PasswordEncoder) rồi lưu vào DB.
 * Tài khoản do Admin tạo trên giao diện luôn có mật khẩu nên không bị ảnh hưởng.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class InitialPasswordSetter implements ApplicationRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.default-password:123456}")
    private String defaultPassword;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        List<User> users = userRepository.findByPasswordHashIsNull();
        if (users.isEmpty()) {
            return;
        }
        if (defaultPassword == null || defaultPassword.length() < 6) {
            log.warn("DEFAULT_PASSWORD phải có ít nhất 6 ký tự, bỏ qua {} tài khoản chưa có mật khẩu", users.size());
            return;
        }
        users.forEach(u -> u.setPasswordHash(passwordEncoder.encode(defaultPassword)));
        userRepository.saveAll(users);
        log.info("Đã đặt mật khẩu ban đầu cho {} tài khoản mẫu", users.size());
    }
}
