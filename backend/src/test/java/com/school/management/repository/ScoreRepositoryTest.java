package com.school.management.repository;

import com.school.management.entity.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

/** Truy vấn điểm theo lớp/môn: GVCN chỉ thấy điểm lớp mình. */
class ScoreRepositoryTest extends RepositoryTestBase {

    @Autowired
    ScoreRepository scores;

    private SchoolClass a1;
    private Subject toan;
    private Subject van;
    private Student hsA1;

    @BeforeEach
    void setUp() {
        a1 = schoolClass("10A1", null);
        SchoolClass a2 = schoolClass("10A2", null);
        toan = subject("TOAN", "Toán");
        van = subject("VAN", "Ngữ văn");
        hsA1 = student("HS0001", a1);
        Student hsA2 = student("HS0002", a2);
        score(hsA1, toan, ScoreType.REGULAR, "8.5");
        score(hsA1, toan, ScoreType.FINAL, "9");
        score(hsA1, van, ScoreType.FINAL, "7");
        score(hsA2, toan, ScoreType.FINAL, "6");
        em.flush();
        em.clear();
    }

    private void score(Student s, Subject subject, ScoreType type, String value) {
        em.persist(Score.builder().student(s).subject(subject).scoreType(type).value(new BigDecimal(value)).build());
    }

    @Test
    @DisplayName("Điểm theo lớp + môn không lẫn sang lớp khác")
    void byClassAndSubject() {
        assertThat(scores.findByClassAndSubject(a1.getId(), toan.getId()))
                .extracting(sc -> sc.getValue().stripTrailingZeros().toPlainString())
                .containsExactlyInAnyOrder("8.5", "9");
    }

    @Test
    @DisplayName("Điểm cả lớp (mọi môn) dùng để tính TB và xếp loại")
    void byClass() {
        assertThat(scores.findByClassId(a1.getId())).hasSize(3);
    }

    @Test
    @DisplayName("Tìm 1 ô điểm cụ thể để cập nhật khi GVCN sửa điểm")
    void findCell() {
        assertThat(scores.findByStudent_IdAndSubject_IdAndScoreType(hsA1.getId(), toan.getId(), ScoreType.FINAL))
                .map(sc -> sc.getValue().compareTo(new BigDecimal("9"))).contains(0);
        assertThat(scores.findByStudent_IdAndSubject_IdAndScoreType(hsA1.getId(), van.getId(), ScoreType.MIDTERM))
                .isEmpty();
    }

    @Test
    @DisplayName("Môn đã có điểm thì không được xóa (SubjectService dựa vào truy vấn này)")
    void subjectHasScores() {
        Subject tin = em.persist(Subject.builder().code("TIN").name("Tin học").build());
        assertThat(scores.existsBySubject_Id(toan.getId())).isTrue();
        assertThat(scores.existsBySubject_Id(tin.getId())).isFalse();
    }
}
