package com.school.management.service;

import com.school.management.config.AppProperties;
import com.school.management.dto.payment.CreatePaymentResponse;
import com.school.management.dto.payment.PaymentDto;
import com.school.management.entity.Payment;
import com.school.management.entity.PaymentStatus;
import com.school.management.entity.StudentFee;
import com.school.management.exception.ApiException;
import com.school.management.repository.PaymentRepository;
import com.school.management.repository.UserRepository;
import com.school.management.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Thanh toán VNPay (API 2.1.0, môi trường sandbox).
 * Luồng: backend tạo URL thanh toán có chữ ký HMAC-SHA512 -> trình duyệt sang VNPay -> VNPay chuyển về
 * vnp_ReturnUrl (frontend gửi lại tham số cho backend kiểm tra) và gọi IPN (khi có địa chỉ công khai).
 * Cả hai đường đều kiểm tra chữ ký, số tiền, mã đơn và chỉ cập nhật 1 lần.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class VnpayService {

    public static final String METHOD = "VNPAY";
    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNP_TIME = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final AppProperties props;
    private final PaymentService paymentService;
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;

    @Transactional
    public CreatePaymentResponse createPayment(Integer studentFeeId, String clientIp) {
        AppProperties.Vnpay vnp = props.vnpay();
        if (vnp == null || !vnp.configured()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Máy chủ chưa cấu hình VNPay (VNPAY_TMN_CODE / VNPAY_HASH_SECRET trong .env)");
        }
        StudentFee sf = paymentService.requirePayableFee(studentFeeId);
        Integer parentId = CurrentUser.get().getId();
        String txnRef = "QLHS" + sf.getId() + "V" + System.currentTimeMillis();
        ZonedDateTime now = ZonedDateTime.now(VN);

        Map<String, String> params = new LinkedHashMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", vnp.tmnCode().trim());
        params.put("vnp_Amount", String.valueOf(sf.getAmount().longValueExact() * 100)); // VNPay tính theo đơn vị x100
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", txnRef);
        params.put("vnp_OrderInfo", ascii("Thanh toan " + sf.getFee().getName() + " " + sf.getStudent().getStudentCode()));
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", vnp.returnUrl());
        params.put("vnp_IpAddr", clientIp);
        params.put("vnp_CreateDate", now.format(VNP_TIME));
        params.put("vnp_ExpireDate", now.plusMinutes(15).format(VNP_TIME));
        String payUrl = vnp.payUrl() + "?" + VnpaySigner.signedQuery(params, vnp.hashSecret().trim());

        paymentRepository.save(Payment.builder().studentFee(sf)
                .payer(userRepository.getReferenceById(parentId)).orderId(txnRef).requestId(txnRef)
                .amount(sf.getAmount()).method(METHOD).status(PaymentStatus.PENDING).build());
        return new CreatePaymentResponse(txnRef, payUrl);
    }

    /** Phụ huynh quay về từ VNPay: frontend gửi nguyên các tham số vnp_* trên URL. */
    @Transactional
    public PaymentDto handleReturn(Map<String, String> params) {
        AppProperties.Vnpay vnp = props.vnpay();
        if (vnp == null || !vnp.configured() || !VnpaySigner.verify(params, vnp.hashSecret().trim())) {
            log.warn("Sai chữ ký VNPay cho đơn {}", params.get("vnp_TxnRef"));
            throw ApiException.badRequest("Chữ ký VNPay không hợp lệ");
        }
        Payment p = findPayment(params);
        if (p.getPayer() == null || !p.getPayer().getId().equals(CurrentUser.get().getId())) {
            throw ApiException.forbidden("Giao dịch không thuộc tài khoản của bạn");
        }
        if (!amountMatches(p, params)) {
            throw ApiException.badRequest("Số tiền không khớp với giao dịch");
        }
        apply(p, params);
        return PaymentDto.from(p);
    }

    /**
     * IPN: VNPay gọi GET về máy chủ. Phải trả JSON {RspCode, Message} theo quy ước của VNPay:
     * 00 thành công, 01 không thấy đơn, 02 đơn đã xử lý, 04 sai số tiền, 97 sai chữ ký, 99 lỗi khác.
     */
    @Transactional
    public Map<String, String> handleIpn(Map<String, String> params) {
        try {
            AppProperties.Vnpay vnp = props.vnpay();
            if (vnp == null || !vnp.configured() || !VnpaySigner.verify(params, vnp.hashSecret().trim())) {
                return rsp("97", "Invalid Checksum");
            }
            Payment p = paymentRepository.findByOrderId(params.getOrDefault("vnp_TxnRef", "")).orElse(null);
            if (p == null || !METHOD.equals(p.getMethod())) {
                return rsp("01", "Order not found");
            }
            if (!amountMatches(p, params)) {
                return rsp("04", "Invalid amount");
            }
            if (p.getStatus() != PaymentStatus.PENDING) {
                return rsp("02", "Order already confirmed");
            }
            apply(p, params);
            return rsp("00", "Confirm Success");
        } catch (RuntimeException e) {
            log.warn("IPN VNPay lỗi: {}", e.getMessage());
            return rsp("99", "Unknown error");
        }
    }

    private Payment findPayment(Map<String, String> params) {
        String txnRef = params.get("vnp_TxnRef");
        Payment p = paymentRepository.findByOrderId(txnRef == null ? "" : txnRef)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy giao dịch " + txnRef));
        if (!METHOD.equals(p.getMethod())) {
            throw ApiException.notFound("Không tìm thấy giao dịch " + txnRef);
        }
        return p;
    }

    private static boolean amountMatches(Payment p, Map<String, String> params) {
        try {
            return Long.parseLong(params.getOrDefault("vnp_Amount", "")) == p.getAmount().longValueExact() * 100;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    /** Cập nhật kết quả, chỉ khi giao dịch còn chờ (gọi lại nhiều lần không đóng tiền 2 lần). */
    private void apply(Payment p, Map<String, String> params) {
        if (p.getStatus() != PaymentStatus.PENDING) {
            return;
        }
        String responseCode = params.getOrDefault("vnp_ResponseCode", "");
        String txnStatus = params.getOrDefault("vnp_TransactionStatus", "");
        p.setTransId(params.get("vnp_TransactionNo"));
        p.setResultCode(parseIntOrNull(responseCode));
        if ("00".equals(responseCode) && "00".equals(txnStatus)) {
            p.setMessage("Thành công");
            paymentService.markSuccess(p);
        } else {
            p.setStatus(PaymentStatus.FAILED);
            p.setMessage(responseMessage(responseCode));
        }
    }

    static String responseMessage(String code) {
        return switch (code) {
            case "07" -> "Giao dịch bị nghi ngờ gian lận";
            case "09" -> "Thẻ chưa đăng ký dịch vụ Internet Banking";
            case "10" -> "Xác thực thông tin thẻ sai quá 3 lần";
            case "11" -> "Hết thời gian chờ thanh toán";
            case "12" -> "Thẻ bị khóa";
            case "13" -> "Nhập sai mật khẩu OTP";
            case "24" -> "Bạn đã hủy giao dịch";
            case "51" -> "Tài khoản không đủ số dư";
            case "65" -> "Vượt quá hạn mức giao dịch trong ngày";
            case "75" -> "Ngân hàng thanh toán đang bảo trì";
            case "79" -> "Nhập sai mật khẩu thanh toán quá số lần quy định";
            default -> "Giao dịch không thành công (mã " + code + ")";
        };
    }

    /** VNPay yêu cầu vnp_OrderInfo là tiếng Việt không dấu, không ký tự đặc biệt. */
    static String ascii(String s) {
        String noMarks = Normalizer.normalize(s.replace('đ', 'd').replace('Đ', 'D'), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        String clean = noMarks.replaceAll("[^A-Za-z0-9 ]", " ").replaceAll("\\s+", " ").trim();
        return clean.length() > 255 ? clean.substring(0, 255) : clean;
    }

    private static Integer parseIntOrNull(String s) {
        try {
            return Integer.valueOf(s);
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static Map<String, String> rsp(String code, String message) {
        Map<String, String> m = new LinkedHashMap<>();
        m.put("RspCode", code);
        m.put("Message", message);
        return m;
    }
}
