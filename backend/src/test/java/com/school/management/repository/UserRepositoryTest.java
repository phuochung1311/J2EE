package com.school.management.repository;

import com.school.management.entity.Role;
import com.school.management.entity.RoleCode;
import com.school.management.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Truy vấn tài khoản dùng cho đăng nhập mật khẩu, đăng nhập Google và mật khẩu ban đầu. */
class UserRepositoryTest extends RepositoryTestBase {

    @Autowired
    UserRepository users;

    private Role teacherRole;

    @BeforeEach
    void setUp() {
        Role adminRole = role(RoleCode.ADMIN);
        teacherRole = role(RoleCode.TEACHER);
        user("admin", "admin@school.vn", adminRole);
        user("gv01", "GV01@Gmail.com", teacherRole);
        user("gv02", "gv02@gmail.com", teacherRole);
        em.flush();
    }

    @Test
    @DisplayName("Đăng nhập được bằng username hoặc email")
    void findByUsernameOrEmail() {
        assertThat(users.findByUsernameOrEmail("gv01", "gv01")).map(User::getUsername).contains("gv01");
        assertThat(users.findByUsernameOrEmail("admin@school.vn", "admin@school.vn")).map(User::getUsername).contains("admin");
        assertThat(users.findByUsernameOrEmail("khongco", "khongco")).isEmpty();
    }

    @Test
    @DisplayName("Đăng nhập Google tìm tài khoản theo email, không phân biệt hoa thường")
    void findByEmailIgnoreCase() {
        assertThat(users.findByEmailIgnoreCase("gv01@gmail.com")).map(User::getUsername).contains("gv01");
        assertThat(users.existsByEmailIgnoreCase("GV02@GMAIL.COM")).isTrue();
    }

    @Test
    @DisplayName("Đếm và lọc theo vai trò (dùng cho dashboard Admin)")
    void byRole() {
        assertThat(users.countByRole_Code(RoleCode.TEACHER)).isEqualTo(2);
        assertThat(users.findByRole_Code(RoleCode.ADMIN)).extracting(User::getUsername).containsExactly("admin");
        assertThat(users.countByRole_Code(RoleCode.PARENT)).isZero();
    }

    @Test
    @DisplayName("Tài khoản mẫu chưa có mật khẩu được InitialPasswordSetter tìm thấy")
    void findWithoutPassword() {
        assertThat(users.findByPasswordHashIsNull()).hasSize(3);
    }

    @Test
    @DisplayName("Username trùng bị CSDL chặn bằng ràng buộc UNIQUE")
    void duplicateUsername() {
        assertThatThrownBy(() -> {
            user("gv01", "khac@gmail.com", teacherRole);
            em.flush();
        }).isInstanceOfAny(DataIntegrityViolationException.class, jakarta.persistence.PersistenceException.class,
                org.hibernate.exception.ConstraintViolationException.class);
    }
}
