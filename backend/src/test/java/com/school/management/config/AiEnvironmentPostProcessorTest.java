package com.school.management.config;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.assertj.core.api.Assertions.assertThat;

/** Không có key thì tắt Spring AI để backend vẫn khởi động. */
class AiEnvironmentPostProcessorTest {

    private final AiEnvironmentPostProcessor processor = new AiEnvironmentPostProcessor();

    @Test
    @DisplayName("Key trống: tắt ChatModel và ChatClient của Spring AI")
    void disablesWithoutKey() {
        MockEnvironment env = new MockEnvironment().withProperty(AiEnvironmentPostProcessor.API_KEY, "");
        processor.postProcessEnvironment(env, null);

        assertThat(env.getProperty("spring.ai.model.chat")).isEqualTo("none");
        assertThat(env.getProperty("spring.ai.chat.client.enabled")).isEqualTo("false");
    }

    @Test
    @DisplayName("Có key: để Spring AI tự cấu hình Gemini như bình thường")
    void keepsWithKey() {
        MockEnvironment env = new MockEnvironment().withProperty(AiEnvironmentPostProcessor.API_KEY, "AIza-test");
        processor.postProcessEnvironment(env, null);

        assertThat(env.getProperty("spring.ai.model.chat")).isNull();
        assertThat(env.getProperty("spring.ai.chat.client.enabled")).isNull();
    }
}
