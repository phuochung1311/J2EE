package com.school.management.service;

import org.junit.jupiter.api.Test;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class VnpaySignerTest {

    private static final String SECRET = "TESTSECRETKEY0123456789ABCDEFGHI";

    private static Map<String, String> params() {
        Map<String, String> p = new LinkedHashMap<>();
        p.put("vnp_Version", "2.1.0");
        p.put("vnp_TxnRef", "QLHS1V1");
        p.put("vnp_Amount", "120000000");
        p.put("vnp_OrderInfo", "Thanh toan Hoc phi HS0001");
        p.put("vnp_ReturnUrl", "http://localhost:5173/payment/vnpay-result");
        p.put("vnp_BankCode", "");
        return p;
    }

    @Test
    void hashDataIsSortedEncodedAndSkipsEmpty() {
        assertThat(VnpaySigner.hashData(params())).isEqualTo(
                "vnp_Amount=120000000&vnp_OrderInfo=Thanh+toan+Hoc+phi+HS0001"
                        + "&vnp_ReturnUrl=http%3A%2F%2Flocalhost%3A5173%2Fpayment%2Fvnpay-result"
                        + "&vnp_TxnRef=QLHS1V1&vnp_Version=2.1.0");
    }

    @Test
    void signatureIsHmacSha512Hex() {
        String sig = VnpaySigner.hmacSha512(SECRET, "abc");
        assertThat(sig).hasSize(128).matches("[0-9a-f]+");
    }

    @Test
    void signedQueryRoundTripsThroughVerify() {
        String query = VnpaySigner.signedQuery(params(), SECRET);
        Map<String, String> back = new HashMap<>();
        for (String pair : query.split("&")) {
            String[] kv = pair.split("=", 2);
            back.put(URLDecoder.decode(kv[0], StandardCharsets.US_ASCII), URLDecoder.decode(kv[1], StandardCharsets.US_ASCII));
        }
        back.put("vnp_SecureHashType", "HmacSHA512");
        assertThat(VnpaySigner.verify(back, SECRET)).isTrue();

        back.put("vnp_Amount", "100");
        assertThat(VnpaySigner.verify(back, SECRET)).isFalse();
        assertThat(VnpaySigner.verify(params(), SECRET)).isFalse();
    }

    @Test
    void orderInfoIsPlainAscii() {
        assertThat(VnpayService.ascii("Thanh toán Học phí học kỳ 1 - Đặng Minh (HS0001)"))
                .isEqualTo("Thanh toan Hoc phi hoc ky 1 Dang Minh HS0001");
    }
}
