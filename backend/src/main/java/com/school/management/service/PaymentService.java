package com.school.management.service;

import com.school.management.dto.payment.PaymentDto;
import com.school.management.entity.*;
import com.school.management.exception.ApiException;
import com.school.management.repository.*;
import com.school.management.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Phần dùng chung của thanh toán học phí: kiểm tra khoản phí được phép thanh toán, đánh dấu thành công
 * và gửi biên lai, xem lịch sử. Phần riêng của cổng VNPay nằm ở VnpayService.
 */
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final StudentFeeRepository studentFeeRepository;
    private final PaymentRepository paymentRepository;
    private final ParentStudentRepository parentStudentRepository;
    private final FeeService feeService;
    private final MailTemplates mailTemplates;

    /** Khoản phí của con phụ huynh đang đăng nhập và chưa đóng. */
    StudentFee requirePayableFee(Integer studentFeeId) {
        StudentFee sf = studentFeeRepository.findById(studentFeeId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy khoản phí"));
        if (!parentStudentRepository.existsByParent_IdAndStudent_Id(CurrentUser.get().getId(), sf.getStudent().getId())) {
            throw ApiException.forbidden("Bạn chỉ thanh toán được khoản phí của con mình");
        }
        if (sf.getStatus() == FeeStatus.PAID) {
            throw ApiException.conflict("Khoản phí này đã được thanh toán");
        }
        return sf;
    }

    /** Giao dịch thành công: đánh dấu đã đóng và gửi biên lai. */
    void markSuccess(Payment p) {
        LocalDateTime now = LocalDateTime.now();
        p.setStatus(PaymentStatus.SUCCESS);
        p.setPaidAt(now);
        StudentFee sf = p.getStudentFee();
        if (sf.getStatus() == FeeStatus.UNPAID) {
            feeService.markPaid(sf, now);
        }
        mailTemplates.sendPaymentReceipt(p);
    }

    @Transactional(readOnly = true)
    public List<PaymentDto> myPayments() {
        return paymentRepository.findByPayer_IdOrderByCreatedAtDesc(CurrentUser.get().getId()).stream()
                .map(PaymentDto::from).toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentDto> recentPayments() {
        return paymentRepository.findTop300ByOrderByCreatedAtDesc().stream().map(PaymentDto::from).toList();
    }
}
