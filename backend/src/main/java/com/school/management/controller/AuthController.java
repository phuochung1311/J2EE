package com.school.management.controller;

import com.school.management.config.AppProperties;
import com.school.management.dto.auth.*;
import com.school.management.service.AuthService;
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

    @GetMapping("/info")
    public AppInfo info() {
        return new AppInfo(props.semesterName(), false);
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
