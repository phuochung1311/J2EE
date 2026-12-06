package com.school.management.repository;

import com.school.management.entity.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Giao dịch VNPay: truy vấn theo mã đơn và job hủy giao dịch treo (PaymentExpiryJob). */
class PaymentRepositoryTest extends RepositoryTestBase {

    @Autowired
    PaymentRepository payments;

    private StudentFee fee;
    private User parent;

    @BeforeEach
    void setUp() {
        parent = user("ph01", "ph01@gmail.com", role(RoleCode.PARENT));
        Student s = student("HS0001", schoolClass("10A1", null));
        fee = studentFee(s, 1_500_000);
    }

    private Payment payment(String orderId, PaymentStatus status) {
        return em.persist(Payment.builder().studentFee(fee).payer(parent).orderId(orderId).requestId(orderId)
                .amount(BigDecimal.valueOf(1_500_000)).status(status).build());
    }

    @Test
    @DisplayName("Tìm giao dịch theo mã đơn vnp_TxnRef")
    void findByOrderId() {
        payment("QLHS1", PaymentStatus.PENDING);
        em.flush();

        assertThat(payments.findByOrderId("QLHS1")).map(Payment::getStatus).contains(PaymentStatus.PENDING);
        assertThat(payments.findByOrderId("KHONGCO")).isEmpty();
    }

    @Test
    @DisplayName("expirePending chỉ chuyển giao dịch PENDING sang FAILED, không đụng giao dịch đã xong")
    void expirePendingOnlyTouchesPending() {
        Payment pending = payment("P1", PaymentStatus.PENDING);
        Payment success = payment("S1", PaymentStatus.SUCCESS);
        Payment failed = payment("F1", PaymentStatus.FAILED);
        em.flush();

        int changed = payments.expirePending(PaymentStatus.PENDING, PaymentStatus.FAILED,
                "Hết thời gian thanh toán", LocalDateTime.now().plusMinutes(1));
        em.clear();

        assertThat(changed).isEqualTo(1);
        Payment p = payments.findById(pending.getId()).orElseThrow();
        assertThat(p.getStatus()).isEqualTo(PaymentStatus.FAILED);
        assertThat(p.getMessage()).isEqualTo("Hết thời gian thanh toán");
        assertThat(payments.findById(success.getId()).orElseThrow().getStatus()).isEqualTo(PaymentStatus.SUCCESS);
        assertThat(payments.findById(failed.getId()).orElseThrow().getStatus()).isEqualTo(PaymentStatus.FAILED);
    }

    @Test
    @DisplayName("expirePending không hủy giao dịch vừa tạo (chưa quá hạn 20 phút)")
    void expirePendingKeepsRecent() {
        Payment pending = payment("P2", PaymentStatus.PENDING);
        em.flush();

        int changed = payments.expirePending(PaymentStatus.PENDING, PaymentStatus.FAILED,
                "Hết thời gian thanh toán", LocalDateTime.now().minusMinutes(20));
        em.clear();

        assertThat(changed).isZero();
        assertThat(payments.findById(pending.getId()).orElseThrow().getStatus()).isEqualTo(PaymentStatus.PENDING);
    }

    @Test
    @DisplayName("Lịch sử thanh toán của phụ huynh, mới nhất trước")
    void historyOfPayer() {
        payment("A", PaymentStatus.FAILED);
        payment("B", PaymentStatus.SUCCESS);
        em.flush();

        List<Payment> list = payments.findByPayer_IdOrderByCreatedAtDesc(parent.getId());
        assertThat(list).extracting(Payment::getOrderId).containsExactlyInAnyOrder("A", "B");
        assertThat(payments.findByStudentFee_IdAndStatus(fee.getId(), PaymentStatus.SUCCESS))
                .extracting(Payment::getOrderId).containsExactly("B");
    }
}
