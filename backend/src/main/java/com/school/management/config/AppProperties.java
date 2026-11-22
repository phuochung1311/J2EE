package com.school.management.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Cấu hình riêng của ứng dụng, khai báo ở mục "app" trong application.yml. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(String semesterName, String frontendUrl, Jwt jwt, Momo momo) {

    public record Jwt(String secret, long expirationMinutes) {
    }

    public record Momo(String endpoint, String partnerCode, String accessKey, String secretKey,
                       String redirectUrl, String ipnUrl) {
    }
}
