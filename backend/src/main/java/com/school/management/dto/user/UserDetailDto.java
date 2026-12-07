package com.school.management.dto.user;

import java.util.List;

/** Chi tiết tài khoản: thêm lớp chủ nhiệm (GVCN) hoặc danh sách con (phụ huynh). */
public record UserDetailDto(UserDto user, Integer homeroomClassId, String homeroomClassName, List<ChildDto> children) {
}
