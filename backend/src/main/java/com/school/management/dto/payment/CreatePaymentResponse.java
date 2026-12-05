package com.school.management.dto.payment;

/** payUrl: trang thanh toán VNPay để trình duyệt chuyển tới. */
public record CreatePaymentResponse(String orderId, String payUrl) {
}
