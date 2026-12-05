package com.school.management.dto.fee;

import java.util.List;

/** Học phí của 1 lớp: các khoản thu áp dụng cho lớp + tình trạng từng học sinh. */
public record ClassFeeOverview(Integer classId, String className, List<FeeDto> fees, List<StudentFeeDto> items) {
}
