package com.school.management.service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;

/** Chữ ký HMAC-SHA256 theo tài liệu MoMo (chuỗi raw ký bằng secretKey, kết quả dạng hex). */
public final class MomoSigner {

    private MomoSigner() {
    }

    public static String sign(String raw, String secretKey) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Không tạo được chữ ký MoMo", e);
        }
    }

    /** So sánh hằng thời gian để tránh dò chữ ký. */
    public static boolean verify(String raw, String secretKey, String signature) {
        if (signature == null) {
            return false;
        }
        return MessageDigest.isEqual(sign(raw, secretKey).getBytes(StandardCharsets.UTF_8),
                signature.toLowerCase().getBytes(StandardCharsets.UTF_8));
    }

    /** Chuỗi raw khi tạo đơn (create). Thứ tự tham số theo alphabet như MoMo yêu cầu. */
    public static String createRaw(String accessKey, long amount, String extraData, String ipnUrl, String orderId,
                                   String orderInfo, String partnerCode, String redirectUrl, String requestId,
                                   String requestType) {
        return "accessKey=" + accessKey + "&amount=" + amount + "&extraData=" + extraData + "&ipnUrl=" + ipnUrl
                + "&orderId=" + orderId + "&orderInfo=" + orderInfo + "&partnerCode=" + partnerCode
                + "&redirectUrl=" + redirectUrl + "&requestId=" + requestId + "&requestType=" + requestType;
    }

    /** Chuỗi raw để kiểm tra kết quả MoMo gửi về (IPN và redirect dùng chung). */
    public static String resultRaw(String accessKey, MomoResult r) {
        return "accessKey=" + accessKey + "&amount=" + r.amount() + "&extraData=" + nz(r.extraData())
                + "&message=" + nz(r.message()) + "&orderId=" + r.orderId() + "&orderInfo=" + nz(r.orderInfo())
                + "&orderType=" + nz(r.orderType()) + "&partnerCode=" + r.partnerCode() + "&payType=" + nz(r.payType())
                + "&requestId=" + r.requestId() + "&responseTime=" + r.responseTime() + "&resultCode=" + r.resultCode()
                + "&transId=" + r.transId();
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }
}
