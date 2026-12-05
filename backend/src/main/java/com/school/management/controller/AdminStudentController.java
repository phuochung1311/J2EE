package com.school.management.controller;

import com.school.management.dto.common.PageResponse;
import com.school.management.dto.student.*;
import com.school.management.entity.StudentStatus;
import com.school.management.service.StudentImportService;
import com.school.management.service.StudentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/** Hồ sơ học sinh - Admin. */
@RestController
@RequestMapping("/api/admin/students")
@RequiredArgsConstructor
public class AdminStudentController {

    private final StudentService studentService;
    private final StudentImportService importService;

    /** classId: lọc theo lớp; unassigned=true: chỉ học sinh chưa phân lớp. */
    @GetMapping
    public PageResponse<StudentDto> search(@RequestParam(required = false) Integer classId,
                                           @RequestParam(defaultValue = "false") boolean unassigned,
                                           @RequestParam(required = false) StudentStatus status,
                                           @RequestParam(required = false) String keyword,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "10") int size) {
        return studentService.search(classId, unassigned, status, keyword, page, size);
    }

    @GetMapping("/{id}")
    public StudentDetailDto detail(@PathVariable Integer id) {
        return studentService.detail(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public StudentDto create(@Valid @RequestBody StudentRequest req) {
        return studentService.create(req);
    }

    @PutMapping("/{id}")
    public StudentDto update(@PathVariable Integer id, @Valid @RequestBody StudentRequest req) {
        return studentService.update(id, req);
    }

    @PatchMapping("/{id}/status")
    public StudentDto updateStatus(@PathVariable Integer id, @Valid @RequestBody StatusUpdateRequest req) {
        return studentService.updateStatus(id, req.status());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Integer id) {
        studentService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/import-template")
    public ResponseEntity<byte[]> template() {
        return ExcelResponses.of("mau-nhap-hoc-sinh.xlsx", importService.template());
    }

    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ImportResult importExcel(@RequestParam("file") MultipartFile file) {
        return importService.importFile(file);
    }
}
