package com.school.management.config;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.env.EnvironmentPostProcessor;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.util.Map;

/**
 * Tắt Spring AI khi chưa có GEMINI_API_KEY, để backend vẫn khởi động bình thường.
 * <p>
 * Starter Gemini mặc định luôn tạo ChatModel; nếu không có key thì việc tạo bean sẽ lỗi.
 * Lớp này chạy trước khi Spring tạo bean (sau khi đã đọc application.yml và .env): key trống thì đặt
 * {@code spring.ai.model.chat=none} và {@code spring.ai.chat.client.enabled=false}. Khi đó không có bean
 * ChatClient nào, {@code AiCommentService} tự chuyển sang trạng thái "chưa bật AI".
 * Đăng ký trong META-INF/spring.factories.
 */
public class AiEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    static final String API_KEY = "spring.ai.google.genai.api-key";

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment env, SpringApplication application) {
        String key = env.getProperty(API_KEY, "");
        if (key.isBlank()) {
            env.getPropertySources().addFirst(new MapPropertySource("ai-disabled", Map.of(
                    "spring.ai.model.chat", "none",
                    "spring.ai.chat.client.enabled", "false")));
        }
    }

    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE; // chạy sau khi Spring Boot đã nạp application.yml và .env
    }
}
