package com.school.management.controller;

import com.school.management.dto.student.StudentLookupDto;
import com.school.management.repository.StudentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Tìm nhanh học sinh theo tên hoặc mã (Admin dùng khi liên kết phụ huynh). */
@RestController
@RequiredArgsConstructor
public class StudentLookupController {

    private final StudentRepository studentRepository;

    @GetMapping("/api/admin/students/lookup")
    @Transactional(readOnly = true)
    public List<StudentLookupDto> lookup(@RequestParam(required = false) String keyword) {
        String k = keyword == null || keyword.isBlank() ? null : keyword.trim();
        return studentRepository.search(null, false, null, k, PageRequest.of(0, 20, Sort.by("fullName")))
                .map(StudentLookupDto::from).getContent();
    }
}
