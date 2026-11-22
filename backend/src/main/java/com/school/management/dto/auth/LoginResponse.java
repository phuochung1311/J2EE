package com.school.management.dto.auth;

public record LoginResponse(String token, long expiresIn, MeResponse user) {
}
