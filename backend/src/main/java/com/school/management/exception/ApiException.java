package com.school.management.exception;

import com.school.management.i18n.Messages;
import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Lỗi nghiệp vụ trả về cho client kèm mã HTTP.
 * {@code code} là mã thông báo trong messages*.properties (ví dụ "error.student.notFound"), args là tham số {0}, {1}...
 * getMessage() luôn là tiếng Việt (để ghi log); GlobalExceptionHandler dịch theo ngôn ngữ của request.
 */
@Getter
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;
    private final transient Object[] args;

    public ApiException(HttpStatus status, String code, Object... args) {
        super(Messages.vi(code, args));
        this.status = status;
        this.code = code;
        this.args = args;
    }

    /** Thông báo theo ngôn ngữ của request hiện tại. */
    public String translated() {
        return Messages.get(code, args);
    }

    public static ApiException notFound(String code, Object... args) {
        return new ApiException(HttpStatus.NOT_FOUND, code, args);
    }

    public static ApiException badRequest(String code, Object... args) {
        return new ApiException(HttpStatus.BAD_REQUEST, code, args);
    }

    public static ApiException conflict(String code, Object... args) {
        return new ApiException(HttpStatus.CONFLICT, code, args);
    }

    public static ApiException forbidden(String code, Object... args) {
        return new ApiException(HttpStatus.FORBIDDEN, code, args);
    }
}
