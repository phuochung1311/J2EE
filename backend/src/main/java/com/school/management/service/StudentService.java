package com.school.management.service;

import com.school.management.dto.common.PageResponse;
import com.school.management.dto.schoolclass.ClassDetailDto;
import com.school.management.dto.schoolclass.ClassDto;
import com.school.management.dto.student.*;
import com.school.management.entity.*;
import com.school.management.exception.ApiException;
import com.school.management.repository.*;
import com.school.management.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Hồ sơ học sinh.
 * Admin: toàn quyền. GVCN: xem lớp mình, sửa thông tin liên hệ. Phụ huynh: xem hồ sơ con mình.
 */
@Service
@RequiredArgsConstructor
public class StudentService {

    private final StudentRepository studentRepository;
    private final SchoolClassRepository classRepository;
    private final ParentStudentRepository parentStudentRepository;
    private final StudentFeeRepository studentFeeRepository;
    private final StudentCodeGenerator codeGenerator;

    // ---------------------------------------------------------------- Admin

    @Transactional(readOnly = true)
    public PageResponse<StudentDto> search(Integer classId, boolean unassigned, StudentStatus status, String keyword,
                                           int page, int size) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("studentCode"));
        return PageResponse.of(studentRepository.search(classId, unassigned, status, blankToNull(keyword), pageable),
                StudentDto::from);
    }

    @Transactional(readOnly = true)
    public StudentDetailDto detail(Integer id) {
        return toDetail(find(id));
    }

    @Transactional
    public StudentDto create(StudentRequest req) {
        String code = blankToNull(req.studentCode());
        if (code == null) {
            code = codeGenerator.next();
        } else {
            code = code.toUpperCase();
            if (studentRepository.existsByStudentCodeIgnoreCase(code)) {
                throw ApiException.conflict("Mã học sinh '" + code + "' đã tồn tại");
            }
        }
        Student s = Student.builder().studentCode(code).build();
        apply(s, req);
        return StudentDto.from(studentRepository.save(s));
    }

    @Transactional
    public StudentDto update(Integer id, StudentRequest req) {
        Student s = find(id);
        String code = blankToNull(req.studentCode());
        if (code != null && !code.equalsIgnoreCase(s.getStudentCode())) {
            code = code.toUpperCase();
            if (studentRepository.existsByStudentCodeIgnoreCase(code)) {
                throw ApiException.conflict("Mã học sinh '" + code + "' đã tồn tại");
            }
            s.setStudentCode(code);
        }
        apply(s, req);
        return StudentDto.from(s);
    }

    @Transactional
    public StudentDto updateStatus(Integer id, StudentStatus status) {
        Student s = find(id);
        s.setStatus(status);
        return StudentDto.from(s);
    }

    @Transactional
    public void delete(Integer id) {
        Student s = find(id);
        if (studentFeeRepository.existsByStudent_IdAndStatus(id, FeeStatus.PAID)) {
            throw ApiException.conflict("Học sinh " + s.getFullName()
                    + " đã có khoản phí đã thanh toán nên không xóa được. Hãy đổi trạng thái sang 'Thôi học' hoặc 'Chuyển trường'.");
        }
        // Điểm, khoản phí chưa đóng, liên kết phụ huynh bị xóa theo (ON DELETE CASCADE trong CSDL).
        studentRepository.delete(s);
    }

    private void apply(Student s, StudentRequest req) {
        s.setFullName(req.fullName().trim());
        s.setGender(req.gender());
        s.setDob(req.dob());
        s.setPhone(blankToNull(req.phone()));
        s.setEmail(blankToNull(req.email()) == null ? null : req.email().trim().toLowerCase());
        s.setAddress(blankToNull(req.address()));
        if (req.status() != null) {
            s.setStatus(req.status());
        }
        if (req.classId() == null) {
            s.setSchoolClass(null);
        } else {
            s.setSchoolClass(classRepository.findById(req.classId())
                    .orElseThrow(() -> ApiException.badRequest("Lớp không tồn tại")));
        }
    }

    // ---------------------------------------------------------------- GVCN

    /** Lớp chủ nhiệm của giáo viên đang đăng nhập. */
    @Transactional(readOnly = true)
    public SchoolClass requireMyClass() {
        return classRepository.findByHomeroomTeacher_Id(CurrentUser.get().getId())
                .orElseThrow(() -> ApiException.notFound("Bạn chưa được phân công chủ nhiệm lớp nào"));
    }

    @Transactional(readOnly = true)
    public ClassDetailDto myClass() {
        SchoolClass c = requireMyClass();
        var students = studentRepository.findBySchoolClass_IdOrderByFullNameAsc(c.getId()).stream()
                .sorted(StudentSort.BY_GIVEN_NAME).toList();
        long studying = students.stream().filter(s -> s.getStatus() == StudentStatus.STUDYING).count();
        return new ClassDetailDto(ClassDto.from(c, studying), students.stream().map(StudentDto::from).toList());
    }

    @Transactional(readOnly = true)
    public StudentDetailDto teacherDetail(Integer studentId) {
        return toDetail(findInMyClass(studentId));
    }

    @Transactional
    public StudentDto updateContact(Integer studentId, ContactUpdateRequest req) {
        Student s = findInMyClass(studentId);
        s.setPhone(blankToNull(req.phone()));
        s.setEmail(blankToNull(req.email()) == null ? null : req.email().trim().toLowerCase());
        s.setAddress(blankToNull(req.address()));
        return StudentDto.from(s);
    }

    @Transactional(readOnly = true)
    public Student findInMyClass(Integer studentId) {
        SchoolClass c = requireMyClass();
        Student s = find(studentId);
        if (s.getSchoolClass() == null || !s.getSchoolClass().getId().equals(c.getId())) {
            throw ApiException.forbidden("Học sinh này không thuộc lớp " + c.getName() + " bạn chủ nhiệm");
        }
        return s;
    }

    // ---------------------------------------------------------------- Phụ huynh

    @Transactional(readOnly = true)
    public List<StudentDto> myChildren() {
        return parentStudentRepository.findByParent_Id(CurrentUser.get().getId()).stream()
                .map(link -> StudentDto.from(link.getStudent())).toList();
    }

    @Transactional(readOnly = true)
    public StudentDetailDto childDetail(Integer studentId) {
        return toDetail(requireMyChild(studentId));
    }

    /** Dùng chung cho các chức năng phụ huynh (điểm, học phí): chỉ được xem con mình. */
    @Transactional(readOnly = true)
    public Student requireMyChild(Integer studentId) {
        if (!parentStudentRepository.existsByParent_IdAndStudent_Id(CurrentUser.get().getId(), studentId)) {
            throw ApiException.forbidden("Bạn chỉ xem được thông tin của con mình");
        }
        return find(studentId);
    }

    // ---------------------------------------------------------------- Chung

    private StudentDetailDto toDetail(Student s) {
        var parents = parentStudentRepository.findByStudent_Id(s.getId()).stream().map(ParentInfoDto::from).toList();
        User teacher = s.getSchoolClass() == null ? null : s.getSchoolClass().getHomeroomTeacher();
        return new StudentDetailDto(StudentDto.from(s), teacher == null ? null : teacher.getFullName(),
                teacher == null ? null : teacher.getPhone(), parents);
    }

    public Student find(Integer id) {
        return studentRepository.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy học sinh"));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
