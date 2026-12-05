package com.school.management.service;

import com.school.management.dto.common.PageResponse;
import com.school.management.dto.user.*;
import com.school.management.entity.*;
import com.school.management.exception.ApiException;
import com.school.management.repository.*;
import com.school.management.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.util.List;

/** Quản lý tài khoản (chỉ Admin). */
@Service
@RequiredArgsConstructor
public class UserService {

    private static final String PASSWORD_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final SchoolClassRepository classRepository;
    private final StudentRepository studentRepository;
    private final ParentStudentRepository parentStudentRepository;
    private final PasswordEncoder passwordEncoder;
    private final MailTemplates mailTemplates;

    @Transactional(readOnly = true)
    public PageResponse<UserDto> search(RoleCode role, String keyword, int page, int size) {
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100), Sort.by("id"));
        return PageResponse.of(userRepository.search(role, blankToNull(keyword), pageable), UserDto::from);
    }

    @Transactional(readOnly = true)
    public UserDetailDto detail(Integer id) {
        User user = find(id);
        Integer classId = null;
        String className = null;
        List<ChildDto> children = List.of();
        if (user.getRoleCode() == RoleCode.TEACHER) {
            var cls = classRepository.findByHomeroomTeacher_Id(id).orElse(null);
            if (cls != null) {
                classId = cls.getId();
                className = cls.getName();
            }
        } else if (user.getRoleCode() == RoleCode.PARENT) {
            children = parentStudentRepository.findByParent_Id(id).stream().map(ChildDto::from).toList();
        }
        return new UserDetailDto(UserDto.from(user), classId, className, children);
    }

    @Transactional
    public UserCredentialResponse create(CreateUserRequest req) {
        String username = req.username().trim();
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByUsername(username)) {
            throw ApiException.conflict("Tên đăng nhập '" + username + "' đã tồn tại");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("Email '" + email + "' đã được dùng cho tài khoản khác");
        }
        Role role = roleRepository.findByCode(req.role())
                .orElseThrow(() -> ApiException.badRequest("Vai trò không hợp lệ"));
        boolean generated = req.password() == null || req.password().isBlank();
        String rawPassword = generated ? randomPassword() : req.password();

        User user = userRepository.save(User.builder()
                .username(username)
                .email(email)
                .passwordHash(passwordEncoder.encode(rawPassword))
                .fullName(req.fullName().trim())
                .phone(blankToNull(req.phone()))
                .gender(req.gender())
                .dob(req.dob())
                .address(blankToNull(req.address()))
                .role(role)
                .build());

        boolean sent = mailTemplates.sendAccountCreated(user, rawPassword);
        return new UserCredentialResponse(UserDto.from(user), generated ? rawPassword : null, sent);
    }

    @Transactional
    public UserDto update(Integer id, UpdateUserRequest req) {
        User user = find(id);
        String email = req.email().trim().toLowerCase();
        userRepository.findByEmailIgnoreCase(email).filter(u -> !u.getId().equals(id)).ifPresent(u -> {
            throw ApiException.conflict("Email '" + email + "' đã được dùng cho tài khoản khác");
        });
        user.setEmail(email);
        user.setFullName(req.fullName().trim());
        user.setPhone(blankToNull(req.phone()));
        user.setGender(req.gender());
        user.setDob(req.dob());
        user.setAddress(blankToNull(req.address()));
        return UserDto.from(user);
    }

    @Transactional
    public UserDto setEnabled(Integer id, boolean enabled) {
        if (!enabled && id.equals(CurrentUser.get().getId())) {
            throw ApiException.badRequest("Bạn không thể tự khóa tài khoản của mình");
        }
        User user = find(id);
        user.setEnabled(enabled);
        return UserDto.from(user);
    }

    @Transactional
    public UserCredentialResponse resetPassword(Integer id) {
        User user = find(id);
        String raw = randomPassword();
        user.setPasswordHash(passwordEncoder.encode(raw));
        boolean sent = mailTemplates.sendPasswordReset(user, raw);
        return new UserCredentialResponse(UserDto.from(user), raw, sent);
    }

    @Transactional
    public void delete(Integer id) {
        if (id.equals(CurrentUser.get().getId())) {
            throw ApiException.badRequest("Bạn không thể xóa tài khoản đang đăng nhập");
        }
        User user = find(id);
        if (user.getRoleCode() == RoleCode.TEACHER) {
            classRepository.findByHomeroomTeacher_Id(id).ifPresent(c -> c.setHomeroomTeacher(null));
        }
        userRepository.delete(user);
    }

    // ---------------- Liên kết phụ huynh - học sinh ----------------

    @Transactional
    public List<ChildDto> linkChild(Integer parentId, LinkChildRequest req) {
        User parent = find(parentId);
        if (parent.getRoleCode() != RoleCode.PARENT) {
            throw ApiException.badRequest("Chỉ tài khoản phụ huynh mới liên kết được với học sinh");
        }
        Student student = studentRepository.findById(req.studentId())
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy học sinh"));
        if (parentStudentRepository.existsByParent_IdAndStudent_Id(parentId, student.getId())) {
            throw ApiException.conflict("Học sinh này đã được liên kết với phụ huynh");
        }
        parentStudentRepository.save(ParentStudent.builder()
                .id(new ParentStudentId(parentId, student.getId()))
                .parent(parent)
                .student(student)
                .relationship(req.relationship() == null ? Relationship.GUARDIAN : req.relationship())
                .build());
        return parentStudentRepository.findByParent_Id(parentId).stream().map(ChildDto::from).toList();
    }

    @Transactional
    public List<ChildDto> unlinkChild(Integer parentId, Integer studentId) {
        var key = new ParentStudentId(parentId, studentId);
        if (!parentStudentRepository.existsById(key)) {
            throw ApiException.notFound("Không tìm thấy liên kết");
        }
        parentStudentRepository.deleteById(key);
        return parentStudentRepository.findByParent_Id(parentId).stream().map(ChildDto::from).toList();
    }

    private User find(Integer id) {
        return userRepository.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
    }

    static String randomPassword() {
        StringBuilder sb = new StringBuilder(10);
        for (int i = 0; i < 10; i++) {
            sb.append(PASSWORD_CHARS.charAt(RANDOM.nextInt(PASSWORD_CHARS.length())));
        }
        return sb.toString();
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
