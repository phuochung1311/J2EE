package com.school.management.dto.student;

import com.school.management.entity.ParentStudent;
import com.school.management.entity.Relationship;
import com.school.management.entity.User;

/** Thông tin liên hệ phụ huynh hiển thị trong hồ sơ học sinh. */
public record ParentInfoDto(Integer id, String fullName, String phone, String email, Relationship relationship) {
    public static ParentInfoDto from(ParentStudent link) {
        User p = link.getParent();
        return new ParentInfoDto(p.getId(), p.getFullName(), p.getPhone(), p.getEmail(), link.getRelationship());
    }
}
