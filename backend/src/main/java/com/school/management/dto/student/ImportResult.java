package com.school.management.dto.student;

import java.util.List;

/** Kết quả nhập Excel: số dòng thêm được và lỗi theo từng dòng (dòng tính theo số thứ tự trong Excel). */
public record ImportResult(int totalRows, int created, List<RowError> errors) {
    public record RowError(int row, String message) {
    }
}
