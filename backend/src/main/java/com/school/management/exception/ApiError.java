package com.school.management.exception;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.LocalDateTime;
import java.util.Map;

/** Định dạng lỗi thống nhất cho mọi API. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiError(int status, String message, Map<String, String> fieldErrors, LocalDateTime timestamp) {

    public static ApiError of(int status, String message) {
        return new ApiError(status, message, null, LocalDateTime.now());
    }
}
