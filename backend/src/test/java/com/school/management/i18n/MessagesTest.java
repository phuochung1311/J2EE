package com.school.management.i18n;

import com.school.management.entity.ScoreType;
import com.school.management.exception.ApiException;
import com.school.management.service.Ranking;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.context.i18n.LocaleContextHolder;

import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

/** Kiểm tra 3 file messages*.properties đồng bộ và mọi mã thông báo dùng trong code đều có bản dịch. */
class MessagesTest {

    private static final Locale EN = Locale.ENGLISH;
    private static final Locale JA = Locale.JAPANESE;

    private static Properties load(String suffix) throws IOException {
        Properties p = new Properties();
        try (var in = MessagesTest.class.getResourceAsStream("/messages" + suffix + ".properties")) {
            assertThat(in).as("messages%s.properties", suffix).isNotNull();
            p.load(new InputStreamReader(in, StandardCharsets.UTF_8));
        }
        return p;
    }

    private static Set<String> placeholders(String text) {
        Set<String> s = new TreeSet<>();
        Matcher m = Pattern.compile("\\{\\d+}").matcher(text);
        while (m.find()) {
            s.add(m.group());
        }
        return s;
    }

    @Test
    @DisplayName("3 ngôn ngữ có cùng bộ mã, không bỏ trống, cùng tham số {0} {1}")
    void filesInSync() throws IOException {
        Properties vi = load("");
        Properties en = load("_en");
        Properties ja = load("_ja");

        assertThat(en.stringPropertyNames()).isEqualTo(vi.stringPropertyNames());
        assertThat(ja.stringPropertyNames()).isEqualTo(vi.stringPropertyNames());
        for (String key : vi.stringPropertyNames()) {
            for (Properties p : List.of(vi, en, ja)) {
                assertThat(p.getProperty(key)).as(key).isNotBlank();
                assertThat(placeholders(p.getProperty(key))).as(key).isEqualTo(placeholders(vi.getProperty(key)));
            }
        }
    }

    @Test
    @DisplayName("Mọi mã thông báo viết trong code (ApiException, Messages, @NotBlank(message=...)) đều có trong file")
    void everyCodeInSourceExists() throws IOException {
        Properties vi = load("");
        Pattern[] patterns = {
                Pattern.compile("ApiException\\.\\w+\\(\"([a-zA-Z.]+)\""),
                Pattern.compile("new ApiException\\(HttpStatus\\.\\w+, \"([a-zA-Z.]+)\""),
                Pattern.compile("Messages\\.(?:get|vi)\\((?:req, |request, )?\"([a-zA-Z.]+)\""),
                Pattern.compile("message = \"\\{([a-zA-Z.]+)}\""),
        };
        Set<String> used = new TreeSet<>();
        try (Stream<Path> files = Files.walk(Path.of("src/main/java"))) {
            for (Path f : files.filter(p -> p.toString().endsWith(".java")).toList()) {
                String src = Files.readString(f);
                for (Pattern p : patterns) {
                    Matcher m = p.matcher(src);
                    while (m.find()) {
                        if (!m.group(1).endsWith(".")) { // mã ghép động, kiểm tra riêng ở dưới
                            used.add(m.group(1));
                        }
                    }
                }
            }
        }
        assertThat(used).hasSizeGreaterThan(100);
        assertThat(used).allSatisfy(code -> assertThat(vi.stringPropertyNames()).as(code).contains(code));
        // Mã ghép động trong code
        for (Ranking r : Ranking.values()) {
            assertThat(vi.getProperty("ranking." + r.name())).isEqualTo(r.getLabel());
        }
        for (ScoreType t : ScoreType.values()) {
            assertThat(vi.getProperty("scoreType." + t.name())).isEqualTo(t.getLabel());
        }
        for (String s : List.of("SUSPENDED", "DROPPED", "TRANSFERRED")) {
            assertThat(vi).containsKey("export.status." + s);
        }
        for (String s : List.of("unverified", "noAccount", "otherGoogle", "failed")) {
            assertThat(vi).containsKey("auth.google." + s);
        }
    }

    @Test
    @DisplayName("Dịch theo ngôn ngữ, có tham số; ngôn ngữ chưa hỗ trợ thì dùng tiếng Việt")
    void resolvesByLocale() {
        assertThat(Messages.get(EN, "subject.codeExists", "TOAN")).isEqualTo("Subject code 'TOAN' already exists");
        assertThat(Messages.get(JA, "subject.codeExists", "TOAN")).isEqualTo("科目コード「TOAN」は既に存在します");
        assertThat(Messages.get(Messages.VI, "subject.codeExists", "TOAN")).isEqualTo("Mã môn 'TOAN' đã tồn tại");
        assertThat(Messages.get(Locale.FRENCH, "error.badCredentials")).isEqualTo("Sai tên đăng nhập hoặc mật khẩu");
        assertThat(Messages.get(Locale.forLanguageTag("en-US"), "error.badCredentials")).isEqualTo("Incorrect username or password");
        // id lớn không bị chèn dấu phẩy hàng nghìn
        assertThat(Messages.get(EN, "score.studentNotInClass", 12345)).isEqualTo("Student (id 12345) is not in this class");
        // câu không có tham số giữ nguyên dấu nháy đơn
        assertThat(Messages.get(EN, "student.onlyOwnChild")).isEqualTo("You can only view your own child's information");
    }

    @Test
    @DisplayName("ApiException: getMessage() luôn tiếng Việt (để ghi log), translated() theo ngôn ngữ request")
    void apiExceptionMessages() {
        ApiException ex = ApiException.conflict("class.hasStudents", "10A1", 35);
        try {
            LocaleContextHolder.setLocale(JA);
            assertThat(ex.getMessage()).isEqualTo("Lớp 10A1 còn 35 học sinh. Hãy chuyển học sinh sang lớp khác trước khi xóa.");
            assertThat(ex.translated()).isEqualTo("クラス10A1にはまだ35名の生徒がいます。削除する前に他のクラスへ移動してください。");
        } finally {
            LocaleContextHolder.resetLocaleContext();
        }
    }

    @Test
    @DisplayName("Xếp loại trong file Excel đổi theo ngôn ngữ, null = chưa đủ điểm")
    void rankingLocalized() {
        try {
            LocaleContextHolder.setLocale(EN);
            assertThat(Ranking.localize("Giỏi")).isEqualTo("Very good");
            assertThat(Ranking.localize(null)).isEqualTo("Incomplete");
            assertThat(Ranking.localize("Không rõ")).isEqualTo("Không rõ");
        } finally {
            LocaleContextHolder.resetLocaleContext();
        }
    }
}
