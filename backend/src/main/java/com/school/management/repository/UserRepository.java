package com.school.management.repository;

import com.school.management.entity.RoleCode;
import com.school.management.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Integer> {

    Optional<User> findByUsername(String username);

    Optional<User> findByEmailIgnoreCase(String email);

    Optional<User> findByUsernameOrEmail(String username, String email);

    boolean existsByUsername(String username);

    boolean existsByEmailIgnoreCase(String email);

    List<User> findByRole_Code(RoleCode code);

    /** Tài khoản chưa có mật khẩu (tài khoản mẫu vừa nạp từ seed.sql). */
    List<User> findByPasswordHashIsNull();

    long countByRole_Code(RoleCode code);

    @Query("""
            SELECT u FROM User u
            WHERE (:role IS NULL OR u.role.code = :role)
              AND (:keyword IS NULL OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(u.username) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    Page<User> search(@Param("role") RoleCode role, @Param("keyword") String keyword, Pageable pageable);
}
