package com.school.management.service;

import com.school.management.config.AiProperties;
import com.school.management.dto.score.StudentReportDto;
import com.school.management.dto.student.StudentDto;
import com.school.management.entity.ScoreType;
import com.school.management.entity.StudentStatus;
import com.school.management.exception.ApiException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Answers;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

/**
 * Nhận xét AI: KHÔNG gọi Gemini thật. ChatClient được giả lập bằng Mockito nên test chạy được khi không có key.
 */
class AiCommentServiceTest {

    private ChatClient chatClient;
    private AiCommentService service;

    @SuppressWarnings("unchecked")
    private static ObjectProvider<ChatClient.Builder> provider(ChatClient.Builder builder) {
        ObjectProvider<ChatClient.Builder> p = mock(ObjectProvider.class);
        when(p.getIfAvailable()).thenReturn(builder);
        return p;
    }

    @BeforeEach
    void setUp() {
        chatClient = mock(ChatClient.class, Answers.RETURNS_DEEP_STUBS);
        ChatClient.Builder builder = mock(ChatClient.Builder.class);
        when(builder.build()).thenReturn(chatClient);
        service = new AiCommentService(provider(builder), new AiRateLimiter(new AiProperties(3, 100, 5)),
                new AiProperties(3, 100, 5));
    }

    private void aiAnswers(String text) {
        when(chatClient.prompt().system(anyString()).user(anyString()).call().content()).thenReturn(text);
    }

    private static StudentReportDto report(int studentId, String toan) {
        StudentDto st = new StudentDto(studentId, "HS0001", "Nguyễn Văn An", null, LocalDate.of(2010, 1, 2),
                "0901234567", "an@example.com", "12 Lê Lợi", StudentStatus.STUDYING, 1, "10A1", null);
        var subjects = List.of(
                new StudentReportDto.SubjectResult(1, "Toán", Map.of(ScoreType.FINAL, new BigDecimal(toan)), new BigDecimal(toan)),
                new StudentReportDto.SubjectResult(2, "Ngữ văn", Map.of(), null));
        return new StudentReportDto(st, "HK1", subjects, new BigDecimal(toan), null);
    }

    @Test
    @DisplayName("Chỉ gửi số liệu ẩn danh cho AI: không có họ tên, mã HS, ngày sinh, SĐT, email, địa chỉ")
    void promptIsAnonymous() {
        String prompt = AiCommentService.buildUserPrompt(report(1, "8.5"));

        assertThat(prompt).contains("Toán: 8.5", "Môn chưa đủ điểm: Ngữ văn", "chưa đủ điểm để xếp loại");
        assertThat(prompt).doesNotContain("Nguyễn Văn An", "HS0001", "2010", "0901234567", "an@example.com", "Lê Lợi", "10A1");
    }

    @Test
    @DisplayName("Điểm không đổi: lần 2 lấy từ cache, không gọi AI lại")
    void usesCache() {
        aiAnswers("Em học tốt môn Toán.");

        var first = service.commentFor(report(1, "8.5"), 10, false);
        var second = service.commentFor(report(1, "8.5"), 10, false);

        assertThat(first.fromCache()).isFalse();
        assertThat(second.fromCache()).isTrue();
        assertThat(second.comment()).isEqualTo("Em học tốt môn Toán.");
        verify(chatClient.prompt().system(anyString()).user(anyString()).call(), times(1)).content();
    }

    @Test
    @DisplayName("Điểm thay đổi: dấu vân tay đổi nên AI viết nhận xét mới")
    void scoreChangeInvalidatesCache() {
        assertThat(AiCommentService.cacheKey(report(1, "8.5")))
                .isNotEqualTo(AiCommentService.cacheKey(report(1, "9")))
                .isNotEqualTo(AiCommentService.cacheKey(report(2, "8.5")));
    }

    @Test
    @DisplayName("Tạo lại (regenerate) bỏ qua cache")
    void regenerateSkipsCache() {
        aiAnswers("Lần 1");
        service.commentFor(report(1, "8.5"), 10, false);
        aiAnswers("Lần 2");

        assertThat(service.commentFor(report(1, "8.5"), 10, true).comment()).isEqualTo("Lần 2");
    }

    @Test
    @DisplayName("Vượt giới hạn mỗi phút: báo 429, lượt lấy từ cache không bị tính")
    void rateLimited() {
        aiAnswers("Nhận xét");
        service.commentFor(report(1, "5"), 10, false);
        service.commentFor(report(1, "5"), 10, false); // cache, không tính lượt
        service.commentFor(report(2, "6"), 10, false);
        service.commentFor(report(3, "7"), 10, false);

        assertThatThrownBy(() -> service.commentFor(report(4, "8"), 10, false))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
        // GVCN khác vẫn dùng được
        assertThat(service.commentFor(report(4, "8"), 11, false).comment()).isEqualTo("Nhận xét");
    }

    @Test
    @DisplayName("AI lỗi: API báo 502; khi gửi email thì bỏ qua nhận xét, không làm hỏng việc gửi")
    void aiErrorFallsBack() {
        when(chatClient.prompt().system(anyString()).user(anyString()).call().content()).thenThrow(new RuntimeException("network down"));

        assertThatThrownBy(() -> service.commentFor(report(1, "8"), 10, false))
                .isInstanceOf(ApiException.class)
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.BAD_GATEWAY);
        assertThat(service.tryCommentFor(report(1, "8"), 10)).isEmpty();
    }

    @Test
    @DisplayName("Gemini hết hạn mức (429 RESOURCE_EXHAUSTED) được báo rõ")
    void quotaExceeded() {
        when(chatClient.prompt().system(anyString()).user(anyString()).call().content())
                .thenThrow(new RuntimeException("429 RESOURCE_EXHAUSTED: quota"));

        assertThatThrownBy(() -> service.commentFor(report(1, "8"), 10, false))
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
    }

    @Test
    @DisplayName("Không có GEMINI_API_KEY: AI tắt, API báo 503, gửi email vẫn chạy (không có nhận xét)")
    void disabledWithoutKey() {
        var off = new AiCommentService(provider(null), new AiRateLimiter(new AiProperties(3, 100, 5)),
                new AiProperties(3, 100, 5));

        assertThat(off.isEnabled()).isFalse();
        assertThatThrownBy(() -> off.commentFor(report(1, "8"), 10, false))
                .extracting(e -> ((ApiException) e).getStatus()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(off.tryCommentFor(report(1, "8"), 10)).isEmpty();
    }

    @Test
    @DisplayName("Làm sạch kết quả: bỏ markdown, gộp dòng, cắt nếu quá dài")
    void cleanOutput() {
        assertThat(AiCommentService.clean("**Em** học tốt.\n\n# Cố gắng thêm môn Văn.")).isEqualTo("Em học tốt. Cố gắng thêm môn Văn.");
        assertThat(AiCommentService.clean("   ")).isEmpty();
        assertThat(AiCommentService.clean(null)).isEmpty();
        assertThat(AiCommentService.clean("Câu dài. ".repeat(400))).hasSizeLessThanOrEqualTo(AiCommentService.MAX_LENGTH + 1);
    }

    @Test
    @DisplayName("AI trả về rỗng thì coi là lỗi, không gửi nhận xét trống")
    void emptyAnswerIsError() {
        aiAnswers("  ");

        assertThat(service.tryCommentFor(report(1, "8"), 10)).isEmpty();
    }

    @Test
    @DisplayName("Key sai: báo rõ cần kiểm tra GEMINI_API_KEY (lỗi gốc nằm sâu trong chuỗi nguyên nhân)")
    void invalidKey() {
        when(chatClient.prompt().system(anyString()).user(anyString()).call().content()).thenThrow(new RuntimeException("Failed to generate content",
                new IllegalStateException("400 . API key not valid. Please pass a valid API key.")));

        assertThatThrownBy(() -> service.commentFor(report(1, "8"), 10, false))
                .hasMessageContaining("GEMINI_API_KEY");
    }

    @Test
    @DisplayName("Đa ngôn ngữ: system prompt đổi ngôn ngữ viết và cách gọi học sinh, mã lạ coi như tiếng Việt")
    void systemPromptByLanguage() {
        assertThat(AiCommentService.systemPrompt("vi")).contains("Viết bằng tiếng Việt", "\"em\"");
        assertThat(AiCommentService.systemPrompt("en")).contains("tiếng Anh (English)", "\"your child\"");
        assertThat(AiCommentService.systemPrompt("ja")).contains("日本語", "お子様");
        assertThat(AiCommentService.systemPrompt("fr")).isEqualTo(AiCommentService.systemPrompt("vi"));
        assertThat(AiCommentService.systemPrompt("en")).doesNotContain("%");
    }

    @Test
    @DisplayName("Đa ngôn ngữ: cache tách theo ngôn ngữ, email luôn dùng bản tiếng Việt")
    void cachePerLanguage() {
        aiAnswers("Nhận xét");

        service.commentFor(report(1, "8.5"), 10, false, "vi");
        var en = service.commentFor(report(1, "8.5"), 10, false, "en");
        var viAgain = service.tryCommentFor(report(1, "8.5"), 10);

        assertThat(en.fromCache()).isFalse();
        assertThat(viAgain).contains("Nhận xét");
        assertThat(AiCommentService.cacheKey(report(1, "8.5"), "en"))
                .isNotEqualTo(AiCommentService.cacheKey(report(1, "8.5"), "vi"));
        verify(chatClient.prompt().system(anyString()).user(anyString()).call(), times(2)).content();
    }
}
