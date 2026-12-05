package com.school.management.dto.user;

import com.school.management.entity.AuthProvider;
import com.school.management.entity.Gender;
import com.school.management.entity.RoleCode;
import com.school.management.entity.User;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record UserDto(
        Integer id,
        String username,
        String email,
        String fullName,
        String phone,
        Gender gender,
        LocalDate dob,
        String address,
        String avatarUrl,
        RoleCode role,
        String roleName,
        AuthProvider authProvider,
        boolean enabled,
        LocalDateTime createdAt
) {
    public static UserDto from(User u) {
        return new UserDto(u.getId(), u.getUsername(), u.getEmail(), u.getFullName(), u.getPhone(), u.getGender(),
                u.getDob(), u.getAddress(), u.getAvatarUrl(), u.getRoleCode(), u.getRole().getName(),
                u.getAuthProvider(), u.isEnabled(), u.getCreatedAt());
    }
}
