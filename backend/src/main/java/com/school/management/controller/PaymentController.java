package com.school.management.controller;

import com.school.management.dto.payment.CreatePaymentResponse;
import com.school.management.dto.payment.PaymentDto;
import com.school.management.service.PaymentService;
import com.school.management.service.VnpayService;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;
    private final VnpayService vnpayService;

    /** Phụ huynh bấm Thanh toán VNPay: trả về URL sang cổng VNPay. */
    @PostMapping("/api/parent/student-fees/{studentFeeId}/vnpay")
    public CreatePaymentResponse createVnpay(@PathVariable Integer studentFeeId, HttpServletRequest request) {
        return vnpayService.createPayment(studentFeeId, clientIp(request));
    }

    /** Trang /payment/vnpay-result của frontend gửi lại các tham số vnp_* để xác nhận. */
    @PostMapping("/api/parent/payments/vnpay/return")
    public PaymentDto vnpayReturn(@RequestBody Map<String, String> params) {
        return vnpayService.handleReturn(params);
    }

    /** VNPay gọi IPN (GET) khi có địa chỉ công khai. Luôn trả 200 kèm RspCode theo quy ước VNPay. */
    @GetMapping("/api/payments/vnpay/ipn")
    public Map<String, String> vnpayIpn(@RequestParam Map<String, String> params) {
        return vnpayService.handleIpn(params);
    }

    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        String ip = forwarded != null && !forwarded.isBlank() ? forwarded.split(",")[0].trim() : request.getRemoteAddr();
        return ip == null || ip.contains(":") ? "127.0.0.1" : ip; // VNPay cần IPv4
    }

    @GetMapping("/api/parent/payments")
    public List<PaymentDto> myPayments() {
        return paymentService.myPayments();
    }

    @GetMapping("/api/admin/payments")
    public List<PaymentDto> recent() {
        return paymentService.recentPayments();
    }
}
