package com.school.management.controller;

import com.school.management.dto.schoolclass.*;
import com.school.management.service.ClassService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/** Lớp học, GVCN, phân lớp - Admin. */
@RestController
@RequestMapping("/api/admin/classes")
@RequiredArgsConstructor
public class AdminClassController {

    private final ClassService classService;

    @GetMapping
    public List<ClassDto> list() {
        return classService.list();
    }

    @GetMapping("/teacher-options")
    public List<TeacherOptionDto> teacherOptions() {
        return classService.teacherOptions();
    }

    @GetMapping("/{id}")
    public ClassDetailDto detail(@PathVariable Integer id) {
        return classService.detail(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ClassDto create(@Valid @RequestBody ClassRequest req) {
        return classService.create(req);
    }

    @PutMapping("/{id}")
    public ClassDto update(@PathVariable Integer id, @Valid @RequestBody ClassRequest req) {
        return classService.update(id, req);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        classService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/students")
    public ClassDetailDto assignStudents(@PathVariable Integer id, @Valid @RequestBody AssignStudentsRequest req) {
        return classService.assignStudents(id, req);
    }

    @DeleteMapping("/{id}/students/{studentId}")
    public ClassDetailDto removeStudent(@PathVariable Integer id, @PathVariable Integer studentId) {
        return classService.removeStudent(id, studentId);
    }
}
