package com.school.management.controller;

import com.school.management.dto.schoolclass.ClassDetailDto;
import com.school.management.dto.student.ContactUpdateRequest;
import com.school.management.dto.student.StudentDetailDto;
import com.school.management.dto.student.StudentDto;
import com.school.management.service.StudentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

/** GVCN xem lớp chủ nhiệm và sửa thông tin liên hệ của học sinh lớp mình. */
@RestController
@RequestMapping("/api/teacher")
@RequiredArgsConstructor
public class TeacherClassController {

    private final StudentService studentService;

    @GetMapping("/class")
    public ClassDetailDto myClass() {
        return studentService.myClass();
    }

    @GetMapping("/students/{id}")
    public StudentDetailDto student(@PathVariable Integer id) {
        return studentService.teacherDetail(id);
    }

    @PutMapping("/students/{id}/contact")
    public StudentDto updateContact(@PathVariable Integer id, @Valid @RequestBody ContactUpdateRequest req) {
        return studentService.updateContact(id, req);
    }
}
