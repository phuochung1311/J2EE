package com.school.management.service;

import com.school.management.dto.dashboard.AdminDashboardDto;
import com.school.management.dto.dashboard.TeacherDashboardDto;
import com.school.management.dto.payment.PaymentDto;
import com.school.management.dto.score.ClassSummaryDto;
import com.school.management.entity.*;
import com.school.management.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;

/** Số liệu cho trang Tổng quan của Admin và GVCN. */
@Service
@RequiredArgsConstructor
public class DashboardService {

    private final StudentRepository studentRepository;
    private final SchoolClassRepository classRepository;
    private final UserRepository userRepository;
    private final StudentFeeRepository studentFeeRepository;
    private final PaymentRepository paymentRepository;
    private final ScoreService scoreService;
    private final StudentService studentService;

    @Transactional(readOnly = true)
    public AdminDashboardDto admin() {
        var classes = classRepository.findAllWithTeacher().stream().sorted(ClassService.NATURAL_ORDER).toList();
        Map<String, Long> ranking = emptyRanking();
        List<AdminDashboardDto.ClassAverage> averages = new ArrayList<>();
        for (SchoolClass c : classes) {
            ClassSummaryDto summary = scoreService.summary(c.getId());
            summary.rankingCounts().forEach((k, v) -> ranking.merge(k, v, Long::sum));
            var studying = summary.rows().stream().filter(r -> r.status() == StudentStatus.STUDYING).toList();
            averages.add(new AdminDashboardDto.ClassAverage(c.getId(), c.getName(), c.getGradeLevel(),
                    ScoreCalculator.semesterAverage(studying.stream().map(ClassSummaryDto.Row::semesterAverage).toList()),
                    studying.size()));
        }
        var recent = paymentRepository.findTop300ByOrderByCreatedAtDesc().stream()
                .filter(p -> p.getStatus() == PaymentStatus.SUCCESS).limit(5).map(PaymentDto::from).toList();
        return new AdminDashboardDto(
                studentRepository.countByStatus(StudentStatus.STUDYING), studentRepository.count(),
                classes.size(), classes.stream().filter(c -> c.getHomeroomTeacher() == null).count(),
                userRepository.countByRole_Code(RoleCode.TEACHER), userRepository.countByRole_Code(RoleCode.PARENT),
                studentFeeRepository.sumAmountByStatus(FeeStatus.PAID),
                studentFeeRepository.sumAmountByStatus(FeeStatus.PAID).add(studentFeeRepository.sumAmountByStatus(FeeStatus.UNPAID)),
                studentFeeRepository.countByStatus(FeeStatus.PAID), studentFeeRepository.countByStatus(FeeStatus.UNPAID),
                ranking, averages, recent);
    }

    @Transactional(readOnly = true)
    public TeacherDashboardDto teacher() {
        SchoolClass c = studentService.requireMyClass();
        ClassSummaryDto summary = scoreService.summary(c.getId());
        var students = scoreService.students(c.getId()).stream().filter(s -> s.getStatus() == StudentStatus.STUDYING).toList();
        Set<Integer> studyingIds = new HashSet<>(students.stream().map(Student::getId).toList());
        var rows = summary.rows().stream().filter(r -> studyingIds.contains(r.studentId())).toList();

        List<TeacherDashboardDto.SubjectAverage> subjectAverages = summary.subjects().stream()
                .map(s -> new TeacherDashboardDto.SubjectAverage(s.id(), s.name(),
                        ScoreCalculator.semesterAverage(rows.stream().map(r -> r.averages().get(s.id())).toList())))
                .toList();
        var top = rows.stream().filter(r -> r.semesterAverage() != null)
                .sorted(Comparator.comparing(ClassSummaryDto.Row::semesterAverage).reversed()).limit(5)
                .map(r -> new TeacherDashboardDto.TopStudent(r.studentId(), r.fullName(), r.semesterAverage(), r.ranking()))
                .toList();
        var fees = studentFeeRepository.findByClassWithDetails(c.getId());
        long paid = fees.stream().filter(f -> f.getStatus() == FeeStatus.PAID).count();
        BigDecimal unpaidAmount = fees.stream().filter(f -> f.getStatus() == FeeStatus.UNPAID)
                .map(StudentFee::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new TeacherDashboardDto(c.getId(), c.getName(), students.size(),
                students.stream().filter(s -> s.getGender() == Gender.MALE).count(),
                students.stream().filter(s -> s.getGender() == Gender.FEMALE).count(),
                ScoreCalculator.semesterAverage(rows.stream().map(ClassSummaryDto.Row::semesterAverage).toList()),
                rows.stream().filter(r -> r.missingSubjects() > 0).count(),
                summary.rankingCounts(), subjectAverages, top, paid, fees.size() - paid, unpaidAmount);
    }

    private static Map<String, Long> emptyRanking() {
        Map<String, Long> m = new LinkedHashMap<>();
        for (Ranking r : Ranking.values()) {
            m.put(r.getLabel(), 0L);
        }
        m.put("Chưa đủ điểm", 0L);
        return m;
    }
}
