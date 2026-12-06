package com.school.management.repository;

import com.school.management.entity.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.boot.test.autoconfigure.orm.jpa.TestEntityManager;

import java.math.BigDecimal;

/**
 * Nền chung cho test tầng repository (@DataJpaTest).
 * <p>
 * Spring Boot thay MySQL bằng CSDL H2 trong bộ nhớ, Hibernate tự tạo bảng từ
 * các Entity rồi xóa sau khi test xong. Mỗi test chạy trong 1 transaction và được rollback nên không
 * ảnh hưởng nhau. Không cần cài MySQL để chạy.
 */
@DataJpaTest(properties = {
        "spring.jpa.hibernate.ddl-auto=create-drop",
        // cột scores.value trùng từ khóa VALUE của H2: để Hibernate tự đặt trong dấu nháy
        "spring.jpa.properties.hibernate.auto_quote_keyword=true"
})
abstract class RepositoryTestBase {

    @Autowired
    protected TestEntityManager em;

    protected Role role(RoleCode code) {
        return em.persist(Role.builder().code(code).name(code.name()).build());
    }

    protected User user(String username, String email, Role role) {
        return em.persist(User.builder().username(username).email(email).fullName("Người dùng " + username)
                .role(role).build());
    }

    protected SchoolClass schoolClass(String name, User teacher) {
        return em.persist(SchoolClass.builder().name(name).gradeLevel(10).homeroomTeacher(teacher).build());
    }

    protected Student student(String code, SchoolClass c) {
        return em.persist(Student.builder().studentCode(code).fullName("Học sinh " + code).schoolClass(c).build());
    }

    protected Subject subject(String code, String name) {
        return em.persist(Subject.builder().code(code).name(name).build());
    }

    protected StudentFee studentFee(Student s, long amount) {
        Fee fee = em.persist(Fee.builder().name("Học phí " + s.getStudentCode()).amount(BigDecimal.valueOf(amount)).build());
        return em.persist(StudentFee.builder().fee(fee).student(s).amount(BigDecimal.valueOf(amount)).build());
    }
}
