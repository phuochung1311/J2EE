package com.school.management.controller;

import com.school.management.dto.common.PageResponse;
import com.school.management.dto.user.*;
import com.school.management.entity.RoleCode;
import com.school.management.service.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Quản lý tài khoản - chỉ ADMIN (chặn ở SecurityConfig theo đường dẫn /api/admin/**). */
@RestController
@RequestMapping("/api/admin/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final UserService userService;

    @GetMapping
    public PageResponse<UserDto> search(@RequestParam(required = false) RoleCode role,
                                        @RequestParam(required = false) String keyword,
                                        @RequestParam(defaultValue = "0") int page,
                                        @RequestParam(defaultValue = "10") int size) {
        return userService.search(role, keyword, page, size);
    }

    @GetMapping("/{id}")
    public UserDetailDto detail(@PathVariable Integer id) {
        return userService.detail(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserCredentialResponse create(@Valid @RequestBody CreateUserRequest req) {
        return userService.create(req);
    }

    @PutMapping("/{id}")
    public UserDto update(@PathVariable Integer id, @Valid @RequestBody UpdateUserRequest req) {
        return userService.update(id, req);
    }

    @PatchMapping("/{id}/status")
    public UserDto setStatus(@PathVariable Integer id, @Valid @RequestBody StatusRequest req) {
        return userService.setEnabled(id, req.enabled());
    }

    @PostMapping("/{id}/reset-password")
    public UserCredentialResponse resetPassword(@PathVariable Integer id) {
        return userService.resetPassword(id);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        userService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/children")
    public List<ChildDto> linkChild(@PathVariable Integer id, @Valid @RequestBody LinkChildRequest req) {
        return userService.linkChild(id, req);
    }

    @DeleteMapping("/{id}/children/{studentId}")
    public List<ChildDto> unlinkChild(@PathVariable Integer id, @PathVariable Integer studentId) {
        return userService.unlinkChild(id, studentId);
    }
}
