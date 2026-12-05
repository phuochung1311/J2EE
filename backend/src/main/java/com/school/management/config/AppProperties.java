package com.school.management.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Cấu hình riêng của ứng dụng, khai báo ở mục "app" trong application.yml. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(String semesterName, String frontendUrl, String googleClientId, String googleClientSecret, Jwt jwt, Vnpay vnpay) {

    /** Đăng nhập Google chỉ bật khi đã điền GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET trong .env. */
    public boolean googleLoginEnabled() {
        return googleClientId != null && !googleClientId.isBlank()
                && googleClientSecret != null && !googleClientSecret.isBlank();
    }

    public record Jwt(String secret, long expirationMinutes) {
    }

    /** VNPay sandbox: vnp_TmnCode và vnp_HashSecret nhận qua email khi đăng ký tại sandbox.vnpayment.vn/devreg. */
    public record Vnpay(String payUrl, String tmnCode, String hashSecret, String returnUrl) {

        public boolean configured() {
            return tmnCode != null && !tmnCode.isBlank() && hashSecret != null && !hashSecret.isBlank();
        }
    }
}
