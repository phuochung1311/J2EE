package com.school.management.service;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** Xếp loại học lực theo điểm TB học kỳ (ngưỡng lấy từ đồ án cũ). */
@Getter
@RequiredArgsConstructor
public enum Ranking {
    EXCELLENT("Xuất sắc", 9.0),
    GOOD("Giỏi", 8.0),
    FAIR("Khá", 6.5),
    AVERAGE("Trung bình", 5.0),
    WEAK("Yếu", 3.5),
    POOR("Kém", 0);

    private final String label;
    private final double min;
}
