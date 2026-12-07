package com.school.management.service;

import com.school.management.dto.schoolclass.*;
import com.school.management.dto.student.StudentDto;
import com.school.management.entity.*;
import com.school.management.exception.ApiException;
import com.school.management.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/** Quản lý lớp học, phân công GVCN và phân lớp cho học sinh (Admin). */
@Service
@RequiredArgsConstructor
public class ClassService {

    /** Sắp xếp 10A1, 10A2, ..., 10A10 thay vì 10A1, 10A10, 10A2. */
    public static final Comparator<SchoolClass> NATURAL_ORDER = Comparator
            .comparing(SchoolClass::getGradeLevel)
            .thenComparing(c -> c.getName().replaceAll("\\d+$", ""))
            .thenComparingInt(c -> {
                String digits = c.getName().replaceAll("^.*?(\\d+)$", "$1");
                return digits.matches("\\d+") && !digits.equals(c.getName()) ? Integer.parseInt(digits) : 0;
            });

    private final SchoolClassRepository classRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final FeeRepository feeRepository;

    @Transactional(readOnly = true)
    public List<ClassDto> list() {
        Map<Integer, Long> counts = studentRepository.countStudyingByClass().stream()
                .collect(Collectors.toMap(r -> (Integer) r[0], r -> (Long) r[1]));
        return classRepository.findAllWithTeacher().stream()
                .sorted(NATURAL_ORDER)
                .map(c -> ClassDto.from(c, counts.getOrDefault(c.getId(), 0L))).toList();
    }

    @Transactional(readOnly = true)
    public ClassDetailDto detail(Integer id) {
        SchoolClass c = find(id);
        var students = studentRepository.findBySchoolClass_IdOrderByFullNameAsc(id).stream()
                .sorted(StudentSort.BY_GIVEN_NAME).toList();
        long studying = students.stream().filter(s -> s.getStatus() == StudentStatus.STUDYING).count();
        return new ClassDetailDto(ClassDto.from(c, studying), students.stream().map(StudentDto::from).toList());
    }

    @Transactional
    public ClassDto create(ClassRequest req) {
        String name = req.name().trim().toUpperCase();
        if (classRepository.existsByNameIgnoreCase(name)) {
            throw ApiException.conflict("Lớp " + name + " đã tồn tại");
        }
        checkGrade(name, req.gradeLevel());
        SchoolClass c = SchoolClass.builder().name(name).gradeLevel(req.gradeLevel())
                .homeroomTeacher(resolveTeacher(req.homeroomTeacherId(), null)).build();
        return ClassDto.from(classRepository.save(c), 0);
    }

    @Transactional
    public ClassDto update(Integer id, ClassRequest req) {
        SchoolClass c = find(id);
        String name = req.name().trim().toUpperCase();
        if (!c.getName().equalsIgnoreCase(name) && classRepository.existsByNameIgnoreCase(name)) {
            throw ApiException.conflict("Lớp " + name + " đã tồn tại");
        }
        checkGrade(name, req.gradeLevel());
        c.setName(name);
        c.setGradeLevel(req.gradeLevel());
        c.setHomeroomTeacher(resolveTeacher(req.homeroomTeacherId(), id));
        return ClassDto.from(c, studentRepository.countBySchoolClass_IdAndStatus(id, StudentStatus.STUDYING));
    }

    @Transactional
    public void delete(Integer id) {
        SchoolClass c = find(id);
        long count = studentRepository.countBySchoolClass_Id(id);
        if (count > 0) {
            throw ApiException.conflict("Lớp " + c.getName() + " còn " + count
                    + " học sinh. Hãy chuyển học sinh sang lớp khác trước khi xóa.");
        }
        if (feeRepository.existsBySchoolClass_Id(id)) {
            throw ApiException.conflict("Lớp " + c.getName() + " đang có khoản thu riêng nên không xóa được.");
        }
        classRepository.delete(c);
    }

    /** Thêm (hoặc chuyển) học sinh vào lớp. */
    @Transactional
    public ClassDetailDto assignStudents(Integer id, AssignStudentsRequest req) {
        SchoolClass c = find(id);
        Set<Integer> ids = new LinkedHashSet<>(req.studentIds());
        var students = studentRepository.findAllById(ids);
        if (students.size() != ids.size()) {
            throw ApiException.badRequest("Có học sinh không tồn tại trong danh sách");
        }
        students.forEach(s -> s.setSchoolClass(c));
        return detail(id);
    }

    /** Đưa học sinh ra khỏi lớp (về trạng thái chưa phân lớp). */
    @Transactional
    public ClassDetailDto removeStudent(Integer id, Integer studentId) {
        find(id);
        Student s = studentRepository.findById(studentId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy học sinh"));
        if (s.getSchoolClass() == null || !s.getSchoolClass().getId().equals(id)) {
            throw ApiException.badRequest("Học sinh " + s.getFullName() + " không thuộc lớp này");
        }
        s.setSchoolClass(null);
        return detail(id);
    }

    /** Danh sách giáo viên (đang hoạt động) kèm lớp đang chủ nhiệm, để chọn GVCN. */
    @Transactional(readOnly = true)
    public List<TeacherOptionDto> teacherOptions() {
        Map<Integer, SchoolClass> byTeacher = classRepository.findAllWithTeacher().stream()
                .filter(c -> c.getHomeroomTeacher() != null)
                .collect(Collectors.toMap(c -> c.getHomeroomTeacher().getId(), c -> c));
        return userRepository.findByRole_Code(RoleCode.TEACHER).stream()
                .filter(User::isEnabled)
                .sorted(Comparator.comparing(User::getUsername))
                .map(t -> {
                    SchoolClass c = byTeacher.get(t.getId());
                    return new TeacherOptionDto(t.getId(), t.getFullName(), t.getEmail(),
                            c == null ? null : c.getId(), c == null ? null : c.getName());
                }).toList();
    }

    private User resolveTeacher(Integer teacherId, Integer classId) {
        if (teacherId == null) {
            return null;
        }
        User t = userRepository.findById(teacherId)
                .orElseThrow(() -> ApiException.badRequest("Giáo viên không tồn tại"));
        if (t.getRoleCode() != RoleCode.TEACHER) {
            throw ApiException.badRequest(t.getFullName() + " không phải tài khoản giáo viên");
        }
        if (!t.isEnabled()) {
            throw ApiException.badRequest("Tài khoản của " + t.getFullName() + " đang bị khóa");
        }
        classRepository.findByHomeroomTeacher_Id(teacherId)
                .filter(other -> !other.getId().equals(classId))
                .ifPresent(other -> {
                    throw ApiException.conflict(t.getFullName() + " đang chủ nhiệm lớp " + other.getName()
                            + ". Mỗi giáo viên chỉ chủ nhiệm 1 lớp.");
                });
        return t;
    }

    private static void checkGrade(String name, int grade) {
        if (!name.startsWith(String.valueOf(grade))) {
            throw ApiException.badRequest("Tên lớp " + name + " không khớp với khối " + grade);
        }
    }

    private SchoolClass find(Integer id) {
        return classRepository.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy lớp"));
    }
}
