package com.school.management.service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;
import java.util.StringJoiner;
import java.util.TreeMap;

/**
 * Chữ ký VNPay 2.1.0: sắp xếp tham số vnp_* theo tên, nối "tên=giá trị đã URL-encode" bằng dấu &,
 * rồi ký HMAC-SHA512 bằng vnp_HashSecret (kết quả dạng hex). Bỏ qua tham số rỗng.
 */
public final class VnpaySigner {

    private VnpaySigner() {
    }

    /** Chuỗi dữ liệu dùng để ký (hashData). Không gồm vnp_SecureHash và vnp_SecureHashType. */
    public static String hashData(Map<String, String> params) {
        StringJoiner joiner = new StringJoiner("&");
        new TreeMap<>(params).forEach((k, v) -> {
            if (v != null && !v.isEmpty() && !k.equals("vnp_SecureHash") && !k.equals("vnp_SecureHashType")) {
                joiner.add(k + "=" + encode(v));
            }
        });
        return joiner.toString();
    }

    /** Query string để chuyển người dùng sang VNPay (đã kèm vnp_SecureHash). */
    public static String signedQuery(Map<String, String> params, String hashSecret) {
        StringJoiner joiner = new StringJoiner("&");
        new TreeMap<>(params).forEach((k, v) -> {
            if (v != null && !v.isEmpty()) {
                joiner.add(encode(k) + "=" + encode(v));
            }
        });
        return joiner + "&vnp_SecureHash=" + hmacSha512(hashSecret, hashData(params));
    }

    /** Kiểm tra chữ ký trên kết quả VNPay trả về (trang return hoặc IPN). */
    public static boolean verify(Map<String, String> params, String hashSecret) {
        String received = params.get("vnp_SecureHash");
        if (received == null || received.isBlank()) {
            return false;
        }
        String expected = hmacSha512(hashSecret, hashData(params));
        return MessageDigest.isEqual(expected.getBytes(StandardCharsets.US_ASCII),
                received.toLowerCase().getBytes(StandardCharsets.US_ASCII));
    }

    public static String hmacSha512(String key, String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA512");
            mac.init(new SecretKeySpec(key.getBytes(StandardCharsets.UTF_8), "HmacSHA512"));
            return HexFormat.of().formatHex(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Không tạo được chữ ký VNPay", e);
        }
    }

    private static String encode(String s) {
        return URLEncoder.encode(s, StandardCharsets.US_ASCII);
    }
}
