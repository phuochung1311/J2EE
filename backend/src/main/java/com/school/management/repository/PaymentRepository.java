package com.school.management.repository;

import com.school.management.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Integer> {

    Optional<Payment> findByOrderId(String orderId);

    List<Payment> findByStudentFee_Student_IdOrderByCreatedAtDesc(Integer studentId);

    List<Payment> findByPayer_IdOrderByCreatedAtDesc(Integer payerId);
}
