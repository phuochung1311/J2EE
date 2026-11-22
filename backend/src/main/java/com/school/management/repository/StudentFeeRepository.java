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

    List<StudentFee> findByStudent_Id(Integer studentId);

    List<StudentFee> findByStudent_SchoolClass_Id(Integer classId);

    boolean existsByFee_IdAndStudent_Id(Integer feeId, Integer studentId);

    long countByStatus(FeeStatus status);

    @Query("SELECT COALESCE(SUM(sf.amount), 0) FROM StudentFee sf WHERE sf.status = :status")
    BigDecimal sumAmountByStatus(@Param("status") FeeStatus status);
}
