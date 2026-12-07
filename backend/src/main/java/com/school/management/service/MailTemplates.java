package com.school.management.service;

import com.school.management.config.AppProperties;
import com.school.management.dto.score.StudentReportDto;
import com.school.management.entity.Payment;
import com.school.management.entity.ScoreType;
import com.school.management.entity.User;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

/** Nội dung các email hệ thống gửi đi. */
@Component
@RequiredArgsConstructor
public class MailTemplates {

    private final MailService mailService;
    private final AppProperties props;

    public boolean sendAccountCreated(User user, String rawPassword) {
        String body = """
                <p>Xin chào <b>%s</b>,</p>
                <p>Nhà trường đã tạo tài khoản cho bạn trên hệ thống Quản lý học sinh.</p>
                <table cellpadding="6" style="border-collapse:collapse">
                  <tr><td>Tên đăng nhập</td><td><b>%s</b></td></tr>
                  <tr><td>Mật khẩu</td><td><b>%s</b></td></tr>
                </table>
                <p>Bạn cũng có thể bấm <i>Đăng nhập bằng Google</i> với địa chỉ email này.</p>
                <p><a href="%s/login">Đăng nhập ngay</a> và đổi mật khẩu ở mục Tài khoản của tôi.</p>
                """.formatted(esc(user.getFullName()), esc(user.getUsername()), esc(rawPassword), props.frontendUrl());
        return mailService.send(user.getEmail(), "Tài khoản Quản lý học sinh của bạn", wrap(body));
    }

    public boolean sendPasswordReset(User user, String rawPassword) {
        String body = """
                <p>Xin chào <b>%s</b>,</p>
                <p>Mật khẩu tài khoản <b>%s</b> đã được quản trị viên đặt lại.</p>
                <p>Mật khẩu mới: <b>%s</b></p>
                <p><a href="%s/login">Đăng nhập</a> và đổi mật khẩu ngay sau khi vào hệ thống.</p>
                """.formatted(esc(user.getFullName()), esc(user.getUsername()), esc(rawPassword), props.frontendUrl());
        return mailService.send(user.getEmail(), "Mật khẩu của bạn đã được đặt lại", wrap(body));
    }

    public String resetLink(String token) {
        return props.frontendUrl() + "/reset-password?token=" + token;
    }

    public boolean sendResetLink(User user, String token, int expireMinutes) {
        String body = """
                <p>Xin chào <b>%s</b>,</p>
                <p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản <b>%s</b>.</p>
                <p style="margin:20px 0"><a href="%s" style="background:#1f6feb;color:#fff;padding:10px 18px;text-decoration:none;border-radius:6px">Đặt lại mật khẩu</a></p>
                <p>Link có hiệu lực trong %d phút và chỉ dùng được 1 lần.</p>
                <p>Nếu bạn không yêu cầu, hãy bỏ qua email này. Mật khẩu hiện tại vẫn giữ nguyên.</p>
                """.formatted(esc(user.getFullName()), esc(user.getUsername()), resetLink(token), expireMinutes);
        return mailService.send(user.getEmail(), "Đặt lại mật khẩu Quản lý học sinh", wrap(body));
    }

    /** Bảng điểm học kỳ gửi phụ huynh. */
    public boolean sendScoreReport(User parent, StudentReportDto report, String teacherName, String aiComment) {
        StringBuilder rows = new StringBuilder();
        for (var s : report.subjects()) {
            rows.append("<tr><td style=\"border:1px solid #e6e9f0\">").append(esc(s.subjectName())).append("</td>");
            for (ScoreType t : ScoreType.values()) {
                rows.append("<td style=\"border:1px solid #e6e9f0;text-align:center\">").append(num(s.scores().get(t))).append("</td>");
            }
            rows.append("<td style=\"border:1px solid #e6e9f0;text-align:center\"><b>").append(avg(s.average())).append("</b></td></tr>");
        }
        StringBuilder head = new StringBuilder("<tr style=\"background:#f4f6fa\"><th style=\"border:1px solid #e6e9f0\">Môn</th>");
        for (ScoreType t : ScoreType.values()) {
            head.append("<th style=\"border:1px solid #e6e9f0\">").append(t.getLabel()).append(" (x").append(t.getWeight()).append(")</th>");
        }
        head.append("<th style=\"border:1px solid #e6e9f0\">TB môn</th></tr>");
        var st = report.student();
        String body = """
                <p>Kính gửi quý phụ huynh <b>%s</b>,</p>
                <p>Giáo viên chủ nhiệm %s gửi kết quả học tập <b>%s</b> của em <b>%s</b> (%s), lớp <b>%s</b>.</p>
                <table cellpadding="6" style="border-collapse:collapse;font-size:13px">%s%s</table>
                <p style="font-size:15px">Điểm TB học kỳ: <b>%s</b> · Xếp loại: <b>%s</b></p>
                %s
                <p>Xem chi tiết tại <a href="%s/parent/scores">trang Phụ huynh</a>.</p>
                """.formatted(esc(parent.getFullName()), esc(teacherName), esc(report.semesterName()),
                esc(st.fullName()), esc(st.studentCode()), esc(st.className()), head, rows,
                avg(report.semesterAverage()), report.ranking() == null ? "Chưa đủ điểm" : esc(report.ranking()),
                commentBlock(aiComment), props.frontendUrl());
        return mailService.send(parent.getEmail(), "Kết quả học tập của " + st.fullName(), wrap(body));
    }

    /** Nhận xét AI luôn được escape HTML: AI có trả về thẻ HTML/script thì cũng chỉ hiện như chữ thường. */
    private static String commentBlock(String aiComment) {
        if (aiComment == null || aiComment.isBlank()) {
            return "";
        }
        return """
                <div style="margin:12px 0;padding:10px 14px;background:#f6f8ff;border-left:4px solid #4f6bed">
                  <div style="font-weight:600;margin-bottom:4px">Nhận xét của giáo viên chủ nhiệm</div>
                  <div>%s</div>
                  <div style="color:#8a93a6;font-size:12px;margin-top:6px">Nhận xét do AI (Google Gemini) gợi ý dựa trên điểm số học kỳ.</div>
                </div>
                """.formatted(esc(aiComment));
    }

    private static String avg(java.math.BigDecimal v) {
        return v == null ? "-" : v.setScale(2, java.math.RoundingMode.HALF_UP).toPlainString();
    }

    private static String num(java.math.BigDecimal v) {
        return v == null ? "-" : v.stripTrailingZeros().toPlainString();
    }

    /** Biên lai sau khi thanh toán thành công, gửi cho phụ huynh đã thanh toán. */
    public boolean sendPaymentReceipt(Payment p) {
        User payer = p.getPayer();
        if (payer == null || payer.getEmail() == null) {
            return false;
        }
        var sf = p.getStudentFee();
        var student = sf.getStudent();
        String body = """
                <p>Xin chào <b>%s</b>,</p>
                <p>Nhà trường đã nhận được khoản thanh toán của quý phụ huynh.</p>
                <table cellpadding="6" style="border-collapse:collapse;border:1px solid #e6e9f0">
                  <tr><td>Học sinh</td><td><b>%s</b> (%s) - Lớp %s</td></tr>
                  <tr><td>Khoản thu</td><td>%s</td></tr>
                  <tr><td>Số tiền</td><td><b>%s đ</b></td></tr>
                  <tr><td>Hình thức</td><td>%s</td></tr>
                  <tr><td>Mã giao dịch</td><td>%s</td></tr>
                  <tr><td>Mã đơn</td><td>%s</td></tr>
                  <tr><td>Thời gian</td><td>%s</td></tr>
                </table>
                <p>Xem lịch sử thanh toán tại <a href="%s/parent/payments">trang Phụ huynh</a>.</p>
                """.formatted(esc(payer.getFullName()), esc(student.getFullName()), esc(student.getStudentCode()),
                esc(student.getSchoolClass() == null ? "-" : student.getSchoolClass().getName()),
                esc(sf.getFee().getName()), String.format("%,d", p.getAmount().longValue()).replace(',', '.'),
                "VNPay", esc(p.getTransId()), esc(p.getOrderId()),
                p.getPaidAt() == null ? "" : p.getPaidAt().format(java.time.format.DateTimeFormatter.ofPattern("HH:mm dd/MM/yyyy")),
                props.frontendUrl());
        return mailService.send(payer.getEmail(), "Biên lai thanh toán " + sf.getFee().getName(), wrap(body));
    }

    String wrap(String inner) {
        return """
                <div style="font-family:Arial,sans-serif;font-size:14px;color:#14213d;max-width:560px">
                  <div style="background:#1f6feb;color:#fff;padding:12px 16px;font-weight:bold">Quản lý học sinh</div>
                  <div style="padding:16px;border:1px solid #e6e9f0;border-top:none">%s</div>
                  <p style="color:#6b7590;font-size:12px">Email tự động, vui lòng không trả lời.</p>
                </div>
                """.formatted(inner);
    }

    static String esc(String s) {
        return s == null ? "" : HtmlUtils.htmlEscape(s);
    }
}
