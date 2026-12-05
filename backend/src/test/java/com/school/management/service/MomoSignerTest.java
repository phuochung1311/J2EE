package com.school.management.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class MomoSignerTest {

    private static final String SECRET = "K951B6PE1waDMi640xX08PD3vg6EkVlz";

    @Test
    void hmacSha256MatchesKnownValue() {
        // Giá trị chuẩn: HMAC-SHA256("key", "The quick brown fox jumps over the lazy dog")
        assertEquals("f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8",
                MomoSigner.sign("The quick brown fox jumps over the lazy dog", "key"));
    }

    @Test
    void createRawKeepsAlphabeticalOrder() {
        String raw = MomoSigner.createRaw("AK", 1000, "", "http://ipn", "O1", "Info", "MOMO", "http://back", "R1",
                "captureWallet");
        assertEquals("accessKey=AK&amount=1000&extraData=&ipnUrl=http://ipn&orderId=O1&orderInfo=Info"
                + "&partnerCode=MOMO&redirectUrl=http://back&requestId=R1&requestType=captureWallet", raw);
    }

    @Test
    void verifyAcceptsOwnSignatureAndRejectsTampered() {
        var result = new MomoResult("MOMO", "O1", "R1", 1000L, "Info", "momo_wallet", 123L, 0, "Thành công.",
                "qr", 1700000000000L, "", null);
        String raw = MomoSigner.resultRaw("AK", result);
        String sig = MomoSigner.sign(raw, SECRET);
        assertTrue(MomoSigner.verify(raw, SECRET, sig));
        assertTrue(MomoSigner.verify(raw, SECRET, sig.toUpperCase()));
        assertFalse(MomoSigner.verify(raw.replace("amount=1000", "amount=1"), SECRET, sig));
        assertFalse(MomoSigner.verify(raw, SECRET, null));
    }
}
