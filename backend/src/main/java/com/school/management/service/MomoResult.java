package com.school.management.service;

/** Kết quả MoMo trả về (body IPN hoặc query string của redirectUrl). */
public record MomoResult(String partnerCode, String orderId, String requestId, Long amount, String orderInfo,
                         String orderType, Long transId, Integer resultCode, String message, String payType,
                         Long responseTime, String extraData, String signature) {
}
