package com.school.management.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Giới hạn dùng AI (mục "app.ai" trong application.yml).
 *
 * @param maxPerMinute   số lần gọi AI tối đa của mỗi GVCN trong 1 phút
 * @param maxPerDay      số lần gọi AI tối đa của cả hệ thống trong 1 ngày
 * @param timeoutSeconds thời gian chờ tối đa cho 1 lần gọi AI
 */
@ConfigurationProperties(prefix = "app.ai")
public record AiProperties(int maxPerMinute, int maxPerDay, int timeoutSeconds) {

    public AiProperties {
        maxPerMinute = maxPerMinute <= 0 ? 10 : maxPerMinute;
        maxPerDay = maxPerDay <= 0 ? 200 : maxPerDay;
        timeoutSeconds = timeoutSeconds <= 0 ? 20 : timeoutSeconds;
    }
}
