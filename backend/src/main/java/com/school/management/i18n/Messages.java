package com.school.management.i18n;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.context.support.ResourceBundleMessageSource;

import java.util.Arrays;
import java.util.Locale;

/**
 * Đa ngôn ngữ cho thông báo backend (messages.properties = tiếng Việt, _en = tiếng Anh, _ja = tiếng Nhật).
 * Ngôn ngữ lấy từ header Accept-Language mà frontend gửi kèm mỗi request; không có header thì dùng tiếng Việt.
 * Bean Validation dùng MessageSource do Spring Boot tạo từ cùng các file này (cấu hình spring.messages trong application.yml).
 */
public final class Messages {

    public static final Locale VI = Locale.forLanguageTag("vi");

    public static final ResourceBundleMessageSource SOURCE = createSource();

    private Messages() {
    }

    private static ResourceBundleMessageSource createSource() {
        ResourceBundleMessageSource s = new ResourceBundleMessageSource();
        s.setBasename("messages");
        s.setDefaultEncoding("UTF-8");
        s.setFallbackToSystemLocale(false);   // ngôn ngữ không hỗ trợ -> messages.properties (tiếng Việt)
        s.setUseCodeAsDefaultMessage(true);   // chuỗi không phải mã (dữ liệu cũ) thì trả nguyên văn
        return s;
    }

    /** Thông báo theo ngôn ngữ của request hiện tại. */
    public static String get(String code, Object... args) {
        return get(LocaleContextHolder.getLocale(), code, args);
    }

    /** Thông báo tiếng Việt (log, email, nội dung lưu DB). */
    public static String vi(String code, Object... args) {
        return get(VI, code, args);
    }

    public static String get(Locale locale, String code, Object... args) {
        return SOURCE.getMessage(code, normalize(args), locale == null ? VI : locale);
    }

    /** Dùng ở filter của Spring Security (chạy trước DispatcherServlet nên chưa có LocaleContextHolder). */
    public static String get(HttpServletRequest request, String code, Object... args) {
        return get(localeOf(request), code, args);
    }

    public static Locale localeOf(HttpServletRequest request) {
        String header = request.getHeader("Accept-Language");
        return header == null || header.isBlank() ? VI : request.getLocale();
    }

    /** Mã ngôn ngữ 2 ký tự của request hiện tại: vi / en / ja (ngôn ngữ khác coi như vi). */
    public static String currentLanguage() {
        String lang = LocaleContextHolder.getLocale().getLanguage();
        return "en".equals(lang) || "ja".equals(lang) ? lang : "vi";
    }

    /** Số để dạng chuỗi để MessageFormat không chèn dấu phân cách hàng nghìn (id 1234 -> "1,234"). */
    private static Object[] normalize(Object[] args) {
        if (args == null || args.length == 0) {
            return null;
        }
        return Arrays.stream(args).map(a -> a instanceof Number ? String.valueOf(a) : a).toArray();
    }
}
