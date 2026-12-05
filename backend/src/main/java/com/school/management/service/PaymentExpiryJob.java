package com.school.management.service;

import com.school.management.entity.PaymentStatus;
import com.school.management.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

/**
 * Giao dịch bị bỏ dở (đóng tab VNPay, bấm quay lại, lỗi khi quay về...) sẽ không bao giờ có kết quả
 * gửi về, nên mãi ở trạng thái PENDING. Link VNPay hết hạn sau 15 phút (vnp_ExpireDate),
 * nên quá 20 phút mà vẫn PENDING thì coi như thất bại.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentExpiryJob {

    private static final int EXPIRE_AFTER_MINUTES = 20;

    private final PaymentRepository paymentRepository;

    @Scheduled(fixedDelay = 5 * 60 * 1000, initialDelay = 10 * 1000) // chạy 10 giây sau khi khởi động, rồi 5 phút/lần
    @Transactional
    public void expireStalePayments() {
        int n = paymentRepository.expirePending(PaymentStatus.PENDING, PaymentStatus.FAILED,
                "Hết thời gian thanh toán", LocalDateTime.now().minusMinutes(EXPIRE_AFTER_MINUTES));
        if (n > 0) {
            log.info("Đã chuyển {} giao dịch quá hạn từ PENDING sang FAILED", n);
        }
    }
}
