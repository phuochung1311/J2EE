package com.school.management.controller;

import com.school.management.config.AppProperties;
import com.school.management.dto.auth.*;
import com.school.management.service.AiCommentService;
import com.school.management.service.AuthService;
import com.school.management.service.PasswordResetService;

import java.util.Map;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final AppProperties props;
    private final PasswordResetService passwordResetService;
    private final AiCommentService aiCommentService;

    @GetMapping("/info")
    public AppInfo info() {
        return new AppInfo(props.semesterName(), props.googleLoginEnabled(), aiCommentService.isEnabled());
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    /** JWT không lưu ở server: client chỉ cần xóa token. API này để frontend gọi cho rõ ràng. */
    @PostMapping("/logout")
    public ResponseEntity<Void> logout() {
        return ResponseEntity.noContent().build();
    }

    /** Luôn trả 200 với cùng một thông báo, dù email có tồn tại hay không. */
    @PostMapping("/forgot-password")
    public Map<String, String> forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        passwordResetService.requestReset(req.email());
        return Map.of("message", "Nếu email có trong hệ thống, link đặt lại mật khẩu đã được gửi. Link có hiệu lực "
                + PasswordResetService.EXPIRE_MINUTES + " phút.");
    }

    @PostMapping("/reset-password")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        passwordResetService.reset(req);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public MeResponse me() {
        return authService.me();
    }

    @PutMapping("/me")
    public MeResponse updateProfile(@Valid @RequestBody UpdateProfileRequest req) {
        return authService.updateProfile(req);
    }

    @PostMapping("/change-password")
    public ResponseEntity<Void> changePassword(@Valid @RequestBody ChangePasswordRequest req) {
        authService.changePassword(req);
        return ResponseEntity.noContent().build();
    }
}
