package com.school.management.repository;

import com.school.management.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Integer> {

    Optional<Payment> findByOrderId(String orderId);

    List<Payment> findTop300ByOrderByCreatedAtDesc();

    List<Payment> findByStudentFee_IdAndStatus(Integer studentFeeId, com.school.management.entity.PaymentStatus status);

    List<Payment> findByStudentFee_IdInAndStatus(java.util.Collection<Integer> ids, com.school.management.entity.PaymentStatus status);

    List<Payment> findByStudentFee_Student_IdOrderByCreatedAtDesc(Integer studentId);

    List<Payment> findByPayer_IdOrderByCreatedAtDesc(Integer payerId);

    /** Chuyển các giao dịch còn chờ, tạo trước thời điểm "before", sang trạng thái thất bại. */
    @Modifying
    @Query("update Payment p set p.status = :failed, p.message = :message where p.status = :pending and p.createdAt < :before")
    int expirePending(@Param("pending") com.school.management.entity.PaymentStatus pending,
                      @Param("failed") com.school.management.entity.PaymentStatus failed,
                      @Param("message") String message,
                      @Param("before") java.time.LocalDateTime before);
}
