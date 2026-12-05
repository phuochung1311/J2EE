package com.school.management.security;

import com.school.management.config.AppProperties;
import com.school.management.entity.Role;
import com.school.management.entity.RoleCode;
import com.school.management.entity.User;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class JwtServiceTest {

    private static AppProperties props(String secret, long minutes) {
        return new AppProperties("HK1", "http://localhost:5173", null, null, new AppProperties.Jwt(secret, minutes), null);
    }

    private static UserPrincipal teacher() {
        Role role = Role.builder().id(2).code(RoleCode.TEACHER).name("GVCN").build();
        return new UserPrincipal(User.builder().id(7).username("gv01").passwordHash("x").fullName("A").role(role).build());
    }

    @Test
    void tokenRoundTripReturnsUserId() {
        JwtService jwt = new JwtService(props("0123456789abcdefghijklmnopqrstuvwxyz", 60));
        String token = jwt.generateToken(teacher());
        assertThat(jwt.parseUserId(token)).contains(7);
    }

    @Test
    void tamperedOrForeignTokenIsRejected() {
        JwtService a = new JwtService(props("0123456789abcdefghijklmnopqrstuvwxyz", 60));
        JwtService b = new JwtService(props("zyxwvutsrqponmlkjihgfedcba9876543210", 60));
        String token = a.generateToken(teacher());
        assertThat(b.parseUserId(token)).isEmpty();
        assertThat(a.parseUserId(token + "x")).isEmpty();
        assertThat(a.parseUserId("not-a-token")).isEmpty();
    }

    @Test
    void expiredTokenIsRejected() {
        JwtService jwt = new JwtService(props("0123456789abcdefghijklmnopqrstuvwxyz", -1));
        assertThat(jwt.parseUserId(jwt.generateToken(teacher()))).isEmpty();
    }

    @Test
    void shortSecretFailsFast() {
        assertThatThrownBy(() -> new JwtService(props("short", 60))).isInstanceOf(IllegalStateException.class);
    }
}
