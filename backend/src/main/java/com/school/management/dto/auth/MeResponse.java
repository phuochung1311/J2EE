package com.school.management.dto.auth;

import com.school.management.dto.user.UserDto;

/** Thông tin người đang đăng nhập + lớp chủ nhiệm (nếu là GVCN). */
public record MeResponse(UserDto profile, Integer homeroomClassId, String homeroomClassName) {
}
