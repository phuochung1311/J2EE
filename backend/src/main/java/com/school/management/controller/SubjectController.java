package com.school.management.controller;

import com.school.management.dto.subject.SubjectDto;
import com.school.management.dto.subject.SubjectRequest;
import com.school.management.service.SubjectService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
public class SubjectController {

    private final SubjectService subjectService;

    /** Danh sách môn đang dạy, dùng chung cho mọi vai trò (bảng điểm, bộ lọc...). */
    @GetMapping("/api/subjects")
    public List<SubjectDto> activeSubjects() {
        return subjectService.findAll(true);
    }

    @GetMapping("/api/admin/subjects")
    public List<SubjectDto> all() {
        return subjectService.findAll(false);
    }

    @PostMapping("/api/admin/subjects")
    @ResponseStatus(HttpStatus.CREATED)
    public SubjectDto create(@Valid @RequestBody SubjectRequest req) {
        return subjectService.create(req);
    }

    @PutMapping("/api/admin/subjects/{id}")
    public SubjectDto update(@PathVariable Integer id, @Valid @RequestBody SubjectRequest req) {
        return subjectService.update(id, req);
    }

    @DeleteMapping("/api/admin/subjects/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        subjectService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
