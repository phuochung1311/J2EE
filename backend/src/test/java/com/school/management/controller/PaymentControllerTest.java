package com.school.management.controller;

import com.school.management.dto.payment.CreatePaymentResponse;
import com.school.management.dto.payment.PaymentDto;
import com.school.management.entity.RoleCode;
import com.school.management.exception.ApiException;
import com.school.management.service.PaymentService;
import com.school.management.service.VnpayService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.startsWith;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Thanh toán VNPay: ai được tạo giao dịch, trang trả về cần JWT, IPN công khai. */
@WebMvcTest(PaymentController.class)
class PaymentControllerTest extends WebMvcTestBase {

    @MockitoBean
    PaymentService paymentService;

    @MockitoBean
    VnpayService vnpayService;

    @Test
    @DisplayName("Phụ huynh tạo giao dịch VNPay nhận về payUrl, IP lấy từ X-Forwarded-For")
    void parentCreatesPayment() throws Exception {
        when(vnpayService.createPayment(10, "113.161.1.2"))
                .thenReturn(new CreatePaymentResponse("QLHS10T1", "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?vnp_TxnRef=QLHS10T1"));

        mvc.perform(post("/api/parent/student-fees/10/vnpay").with(as(RoleCode.PARENT))
                        .header("X-Forwarded-For", "113.161.1.2, 10.0.0.1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.orderId").value("QLHS10T1"))
                .andExpect(jsonPath("$.payUrl", startsWith("https://sandbox.vnpayment.vn/")));
    }

    @Test
    @DisplayName("Địa chỉ IPv6 (::1 khi chạy localhost) được đổi sang 127.0.0.1 vì VNPay chỉ nhận IPv4")
    void ipv6FallsBackToLoopback() throws Exception {
        when(vnpayService.createPayment(eq(10), eq("127.0.0.1"))).thenReturn(new CreatePaymentResponse("A", "B"));

        mvc.perform(post("/api/parent/student-fees/10/vnpay").with(as(RoleCode.PARENT))
                        .with(req -> {
                            req.setRemoteAddr("0:0:0:0:0:0:0:1");
                            return req;
                        }))
                .andExpect(status().isOk());

        verify(vnpayService).createPayment(10, "127.0.0.1");
    }

    @Test
    @DisplayName("GVCN và Admin không tạo được giao dịch thay phụ huynh")
    void onlyParentCanPay() throws Exception {
        mvc.perform(post("/api/parent/student-fees/10/vnpay").with(as(RoleCode.TEACHER)))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/parent/student-fees/10/vnpay").with(as(RoleCode.ADMIN)))
                .andExpect(status().isForbidden());

        verifyNoInteractions(vnpayService);
    }

    @Test
    @DisplayName("Khoản đã đóng thì service báo lỗi, controller trả nguyên thông báo")
    void alreadyPaid() throws Exception {
        when(vnpayService.createPayment(eq(10), anyString()))
                .thenThrow(ApiException.badRequest("Khoản này đã được thanh toán"));

        mvc.perform(post("/api/parent/student-fees/10/vnpay").with(as(RoleCode.PARENT)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Khoản này đã được thanh toán"));
    }

    @Test
    @DisplayName("Trang trả về VNPay phải kèm JWT (lỗi 401 từng gặp khi VNPAY_RETURN_URL trỏ về backend)")
    void returnNeedsToken() throws Exception {
        mvc.perform(post("/api/parent/payments/vnpay/return")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vnp_ResponseCode\":\"00\"}"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(vnpayService);
    }

    @Test
    @DisplayName("Trang trả về VNPay có JWT: chuyển nguyên các tham số vnp_* cho service kiểm tra chữ ký")
    void returnWithToken() throws Exception {
        PaymentDto dto = mock(PaymentDto.class);
        when(vnpayService.handleReturn(anyMap())).thenReturn(dto);

        mvc.perform(post("/api/parent/payments/vnpay/return").with(as(RoleCode.PARENT))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"vnp_TxnRef\":\"QLHS10T1\",\"vnp_ResponseCode\":\"00\",\"vnp_SecureHash\":\"abc\"}"))
                .andExpect(status().isOk());

        verify(vnpayService).handleReturn(Map.of(
                "vnp_TxnRef", "QLHS10T1", "vnp_ResponseCode", "00", "vnp_SecureHash", "abc"));
    }

    @Test
    @DisplayName("IPN là API công khai (VNPay gọi từ server của họ, không có JWT)")
    void ipnIsPublic() throws Exception {
        when(vnpayService.handleIpn(anyMap())).thenReturn(Map.of("RspCode", "97", "Message", "Invalid signature"));

        mvc.perform(get("/api/payments/vnpay/ipn").param("vnp_TxnRef", "X").param("vnp_SecureHash", "sai"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.RspCode").value("97"));
    }

    @Test
    @DisplayName("Lịch sử giao dịch toàn trường chỉ Admin xem được")
    void recentPaymentsAdminOnly() throws Exception {
        when(paymentService.recentPayments()).thenReturn(List.of());

        mvc.perform(get("/api/admin/payments").with(as(RoleCode.ADMIN))).andExpect(status().isOk());
        mvc.perform(get("/api/admin/payments").with(as(RoleCode.PARENT))).andExpect(status().isForbidden());
    }
}
