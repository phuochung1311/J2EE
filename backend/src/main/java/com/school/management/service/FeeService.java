package com.school.management.service;

import com.school.management.dto.fee.*;
import com.school.management.entity.*;
import com.school.management.exception.ApiException;
import com.school.management.repository.*;
import com.school.management.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Khoản thu (học phí, BHYT, quỹ lớp...). Khi tạo khoản thu, mỗi học sinh đang học trong phạm vi
 * (toàn trường hoặc 1 lớp) được tạo 1 dòng student_fees để theo dõi đã đóng / chưa đóng.
 */
@Service
@RequiredArgsConstructor
public class FeeService {

    public static final String METHOD_CASH = "CASH";

    private final FeeRepository feeRepository;
    private final StudentFeeRepository studentFeeRepository;
    private final StudentRepository studentRepository;
    private final SchoolClassRepository classRepository;
    private final PaymentRepository paymentRepository;
    private final ParentStudentRepository parentStudentRepository;
    private final UserRepository userRepository;

    // ---------------------------------------------------------------- Admin

    @Transactional(readOnly = true)
    public List<FeeDto> list() {
        Map<Integer, Object[]> stats = toMap(studentFeeRepository.statsByFee());
        return feeRepository.findAllByOrderByCreatedAtDesc().stream().map(f -> toDto(f, stats.get(f.getId()))).toList();
    }

    @Transactional
    public FeeDto create(FeeRequest req) {
        SchoolClass cls = req.classId() == null ? null : classRepository.findById(req.classId())
                .orElseThrow(() -> ApiException.badRequest("Lớp không tồn tại"));
        Fee fee = feeRepository.save(Fee.builder()
                .name(req.name().trim())
                .description(blankToNull(req.description()))
                .amount(req.amount())
                .dueDate(req.dueDate())
                .schoolClass(cls)
                .createdBy(userRepository.getReferenceById(CurrentUser.get().getId()))
                .build());
        addMissingStudents(fee);
        return detail(fee.getId());
    }

    /** Sửa tên, mô tả, hạn đóng, số tiền. Số tiền mới chỉ áp dụng cho học sinh chưa đóng. */
    @Transactional
    public FeeDto update(Integer id, FeeRequest req) {
        Fee fee = find(id);
        Integer currentClass = fee.getSchoolClass() == null ? null : fee.getSchoolClass().getId();
        if (!Objects.equals(currentClass, req.classId())) {
            throw ApiException.badRequest("Không đổi được phạm vi áp dụng của khoản thu. Hãy tạo khoản thu mới.");
        }
        fee.setName(req.name().trim());
        fee.setDescription(blankToNull(req.description()));
        fee.setDueDate(req.dueDate());
        if (fee.getAmount().compareTo(req.amount()) != 0) {
            fee.setAmount(req.amount());
            studentFeeRepository.findByFee_Id(id).stream()
                    .filter(sf -> sf.getStatus() == FeeStatus.UNPAID)
                    .forEach(sf -> sf.setAmount(req.amount()));
        }
        return detail(id);
    }

    @Transactional
    public void delete(Integer id) {
        Fee fee = find(id);
        if (studentFeeRepository.existsByFee_IdAndStatus(id, FeeStatus.PAID)) {
            throw ApiException.conflict("Khoản thu '" + fee.getName() + "' đã có học sinh đóng tiền nên không xóa được.");
        }
        feeRepository.delete(fee);
    }

    /** Thêm học sinh mới vào phạm vi khoản thu (vd. học sinh mới nhập học sau khi tạo khoản thu). */
    @Transactional
    public int syncStudents(Integer id) {
        return addMissingStudents(find(id));
    }

    @Transactional(readOnly = true)
    public List<StudentFeeDto> students(Integer feeId) {
        find(feeId);
        var list = studentFeeRepository.findByFeeWithStudent(feeId);
        Map<Integer, String> methods = paidMethods(list);
        return list.stream()
                .sorted(Comparator.comparing((StudentFee sf) -> sf.getStudent().getSchoolClass() == null ? ""
                        : sf.getStudent().getSchoolClass().getName()).thenComparing(sf -> sf.getStudent(), StudentSort.BY_GIVEN_NAME))
                .map(sf -> StudentFeeDto.from(sf, methods.get(sf.getId()))).toList();
    }

    /** Admin xác nhận đã thu tiền mặt hoặc hủy xác nhận (chỉ hủy được khoản thu tiền mặt). */
    @Transactional
    public StudentFeeDto setPaid(Integer studentFeeId, boolean paid) {
        StudentFee sf = studentFeeRepository.findById(studentFeeId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy khoản phí của học sinh"));
        if (paid) {
            if (sf.getStatus() == FeeStatus.PAID) {
                throw ApiException.conflict("Khoản này đã được đóng");
            }
            LocalDateTime now = LocalDateTime.now();
            String orderId = "CASH-" + sf.getId() + "-" + System.currentTimeMillis();
            paymentRepository.save(Payment.builder().studentFee(sf).orderId(orderId).requestId(orderId)
                    .amount(sf.getAmount()).method(METHOD_CASH).status(PaymentStatus.SUCCESS)
                    .message("Thu tiền mặt - xác nhận bởi " + CurrentUser.get().getFullName()).paidAt(now).build());
            markPaid(sf, now);
        } else {
            if (sf.getStatus() == FeeStatus.UNPAID) {
                throw ApiException.conflict("Khoản này đang ở trạng thái chưa đóng");
            }
            var success = paymentRepository.findByStudentFee_IdAndStatus(sf.getId(), PaymentStatus.SUCCESS);
            if (success.stream().anyMatch(p -> !METHOD_CASH.equals(p.getMethod()))) {
                throw ApiException.conflict("Khoản này đã thanh toán trực tuyến (VNPay) nên không hủy được");
            }
            success.forEach(p -> {
                p.setStatus(PaymentStatus.FAILED);
                p.setMessage("Đã hủy xác nhận thu tiền mặt bởi " + CurrentUser.get().getFullName());
            });
            sf.setStatus(FeeStatus.UNPAID);
            sf.setPaidAt(null);
        }
        return StudentFeeDto.from(sf, paid ? METHOD_CASH : null);
    }

    /** Dùng chung cho thu tiền mặt và thanh toán VNPay. */
    public void markPaid(StudentFee sf, LocalDateTime paidAt) {
        sf.setStatus(FeeStatus.PAID);
        sf.setPaidAt(paidAt);
    }

    // ---------------------------------------------------------------- GVCN / Admin theo lớp

    @Transactional(readOnly = true)
    public ClassFeeOverview classOverview(Integer classId) {
        SchoolClass c = classRepository.findById(classId).orElseThrow(() -> ApiException.notFound("Không tìm thấy lớp"));
        Map<Integer, Object[]> stats = toMap(studentFeeRepository.statsByFeeForClass(classId));
        var fees = feeRepository.findApplicableToClass(classId).stream().map(f -> toDto(f, stats.get(f.getId()))).toList();
        var items = studentFeeRepository.findByClassWithDetails(classId);
        Map<Integer, String> methods = paidMethods(items);
        return new ClassFeeOverview(c.getId(), c.getName(), fees, items.stream()
                .sorted(Comparator.comparing((StudentFee sf) -> sf.getStudent(), StudentSort.BY_GIVEN_NAME))
                .map(sf -> StudentFeeDto.from(sf, methods.get(sf.getId()))).toList());
    }

    // ---------------------------------------------------------------- Phụ huynh

    @Transactional(readOnly = true)
    public List<StudentFeeDto> myChildrenFees() {
        Set<Integer> ids = parentStudentRepository.findByParent_Id(CurrentUser.get().getId()).stream()
                .map(link -> link.getStudent().getId()).collect(Collectors.toSet());
        if (ids.isEmpty()) {
            return List.of();
        }
        var list = studentFeeRepository.findByStudentsWithDetails(ids);
        Map<Integer, String> methods = paidMethods(list);
        return list.stream().map(sf -> StudentFeeDto.from(sf, methods.get(sf.getId()))).toList();
    }

    // ---------------------------------------------------------------- Nội bộ

    private int addMissingStudents(Fee fee) {
        List<Student> scope = fee.getSchoolClass() == null
                ? studentRepository.findByStatus(StudentStatus.STUDYING)
                : studentRepository.findBySchoolClass_IdAndStatus(fee.getSchoolClass().getId(), StudentStatus.STUDYING);
        Set<Integer> existing = studentFeeRepository.findByFee_Id(fee.getId()).stream()
                .map(sf -> sf.getStudent().getId()).collect(Collectors.toSet());
        var toAdd = scope.stream().filter(s -> !existing.contains(s.getId()))
                .map(s -> StudentFee.builder().fee(fee).student(s).amount(fee.getAmount()).build()).toList();
        studentFeeRepository.saveAll(toAdd);
        return toAdd.size();
    }

    private FeeDto detail(Integer id) {
        studentFeeRepository.flush();
        Object[] stat = toMap(studentFeeRepository.statsByFee()).get(id);
        return toDto(find(id), stat);
    }

    private Map<Integer, String> paidMethods(List<StudentFee> list) {
        var paidIds = list.stream().filter(sf -> sf.getStatus() == FeeStatus.PAID).map(StudentFee::getId).toList();
        if (paidIds.isEmpty()) {
            return Map.of();
        }
        return paymentRepository.findByStudentFee_IdInAndStatus(paidIds, PaymentStatus.SUCCESS).stream()
                .collect(Collectors.toMap(p -> p.getStudentFee().getId(), Payment::getMethod, (a, b) -> b));
    }

    private static Map<Integer, Object[]> toMap(List<Object[]> rows) {
        return rows.stream().collect(Collectors.toMap(r -> (Integer) r[0], r -> r));
    }

    private static FeeDto toDto(Fee f, Object[] stat) {
        long total = stat == null ? 0 : ((Number) stat[1]).longValue();
        long paid = stat == null ? 0 : ((Number) stat[2]).longValue();
        BigDecimal paidAmount = stat == null ? BigDecimal.ZERO : (BigDecimal) stat[3];
        BigDecimal totalAmount = stat == null ? BigDecimal.ZERO : (BigDecimal) stat[4];
        return new FeeDto(f.getId(), f.getName(), f.getDescription(), f.getAmount(), f.getDueDate(),
                f.getSchoolClass() == null ? null : f.getSchoolClass().getId(),
                f.getSchoolClass() == null ? null : f.getSchoolClass().getName(),
                f.getCreatedBy() == null ? null : f.getCreatedBy().getFullName(), f.getCreatedAt(),
                total, paid, paidAmount, totalAmount);
    }

    private Fee find(Integer id) {
        return feeRepository.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy khoản thu"));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
