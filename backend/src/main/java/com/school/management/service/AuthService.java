package com.school.management.service;

import com.school.management.dto.auth.*;
import com.school.management.dto.user.UserDto;
import com.school.management.entity.RoleCode;
import com.school.management.entity.User;
import com.school.management.exception.ApiException;
import com.school.management.repository.SchoolClassRepository;
import com.school.management.repository.UserRepository;
import com.school.management.security.CurrentUser;
import com.school.management.security.JwtService;
import com.school.management.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final SchoolClassRepository classRepository;
    private final PasswordEncoder passwordEncoder;

    public LoginResponse login(LoginRequest req) {
        var auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.username().trim(), req.password()));
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        return issueToken(principal);
    }

    /** Cấp JWT cho người dùng đã xác thực (dùng chung cho đăng nhập mật khẩu và Google). */
    @Transactional(readOnly = true)
    public LoginResponse issueToken(UserPrincipal principal) {
        return new LoginResponse(jwtService.generateToken(principal), jwtService.getExpirationSeconds(),
                me(principal.getId()));
    }

    @Transactional(readOnly = true)
    public MeResponse me() {
        return me(CurrentUser.get().getId());
    }

    private MeResponse me(Integer userId) {
        User user = findUser(userId);
        Integer classId = null;
        String className = null;
        if (user.getRoleCode() == RoleCode.TEACHER) {
            var cls = classRepository.findByHomeroomTeacher_Id(user.getId()).orElse(null);
            if (cls != null) {
                classId = cls.getId();
                className = cls.getName();
            }
        }
        return new MeResponse(UserDto.from(user), classId, className);
    }

    @Transactional
    public void changePassword(ChangePasswordRequest req) {
        User user = findUser(CurrentUser.get().getId());
        // Tài khoản chỉ đăng nhập Google chưa có mật khẩu: cho đặt mật khẩu lần đầu
        if (user.getPasswordHash() != null) {
            if (req.currentPassword() == null || !passwordEncoder.matches(req.currentPassword(), user.getPasswordHash())) {
                throw ApiException.badRequest("Mật khẩu hiện tại không đúng");
            }
            if (passwordEncoder.matches(req.newPassword(), user.getPasswordHash())) {
                throw ApiException.badRequest("Mật khẩu mới phải khác mật khẩu hiện tại");
            }
        }
        user.setPasswordHash(passwordEncoder.encode(req.newPassword()));
    }

    @Transactional
    public MeResponse updateProfile(UpdateProfileRequest req) {
        User user = findUser(CurrentUser.get().getId());
        user.setFullName(req.fullName().trim());
        user.setPhone(blankToNull(req.phone()));
        user.setGender(req.gender());
        user.setDob(req.dob());
        user.setAddress(blankToNull(req.address()));
        return me(user.getId());
    }

    private User findUser(Integer id) {
        return userRepository.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy tài khoản"));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
