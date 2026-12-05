package com.school.management.repository;

import com.school.management.entity.FeeStatus;
import com.school.management.entity.StudentFee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface StudentFeeRepository extends JpaRepository<StudentFee, Integer> {

    List<StudentFee> findByFee_Id(Integer feeId);

    @Query("""
            SELECT sf FROM StudentFee sf JOIN FETCH sf.fee JOIN FETCH sf.student s LEFT JOIN FETCH s.schoolClass
            WHERE sf.fee.id = :feeId
            """)
    List<StudentFee> findByFeeWithStudent(@Param("feeId") Integer feeId);

    @Query("""
            SELECT sf FROM StudentFee sf JOIN FETCH sf.fee f JOIN FETCH sf.student s LEFT JOIN FETCH s.schoolClass
            WHERE s.schoolClass.id = :classId AND (f.schoolClass IS NULL OR f.schoolClass.id = :classId)
            """)
    List<StudentFee> findByClassWithDetails(@Param("classId") Integer classId);

    @Query("""
            SELECT sf FROM StudentFee sf JOIN FETCH sf.fee f JOIN FETCH sf.student s LEFT JOIN FETCH s.schoolClass
            WHERE s.id IN :studentIds
            ORDER BY sf.status DESC, f.dueDate
            """)
    List<StudentFee> findByStudentsWithDetails(@Param("studentIds") java.util.Collection<Integer> studentIds);

    /** [feeId, số HS, số đã đóng, tiền đã đóng, tổng tiền]. */
    @Query("""
            SELECT sf.fee.id, COUNT(sf),
                   SUM(CASE WHEN sf.status = com.school.management.entity.FeeStatus.PAID THEN 1 ELSE 0 END),
                   COALESCE(SUM(CASE WHEN sf.status = com.school.management.entity.FeeStatus.PAID THEN sf.amount ELSE 0 END), 0),
                   COALESCE(SUM(sf.amount), 0)
            FROM StudentFee sf GROUP BY sf.fee.id
            """)
    List<Object[]> statsByFee();

    @Query("""
            SELECT sf.fee.id, COUNT(sf),
                   SUM(CASE WHEN sf.status = com.school.management.entity.FeeStatus.PAID THEN 1 ELSE 0 END),
                   COALESCE(SUM(CASE WHEN sf.status = com.school.management.entity.FeeStatus.PAID THEN sf.amount ELSE 0 END), 0),
                   COALESCE(SUM(sf.amount), 0)
            FROM StudentFee sf WHERE sf.student.schoolClass.id = :classId GROUP BY sf.fee.id
            """)
    List<Object[]> statsByFeeForClass(@Param("classId") Integer classId);

    boolean existsByFee_IdAndStatus(Integer feeId, FeeStatus status);

    List<StudentFee> findByStudent_Id(Integer studentId);

    List<StudentFee> findByStudent_SchoolClass_Id(Integer classId);

    boolean existsByFee_IdAndStudent_Id(Integer feeId, Integer studentId);

    long countByStatus(FeeStatus status);

    boolean existsByStudent_IdAndStatus(Integer studentId, FeeStatus status);

    @Query("SELECT COALESCE(SUM(sf.amount), 0) FROM StudentFee sf WHERE sf.status = :status")
    BigDecimal sumAmountByStatus(@Param("status") FeeStatus status);
}
