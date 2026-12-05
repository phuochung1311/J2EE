package com.school.management.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** Loại điểm và hệ số, giữ nguyên công thức của đồ án cũ. */
@Getter
@RequiredArgsConstructor
public enum ScoreType {
    REGULAR("15 phút", 1),
    TEST_45("1 tiết", 2),
    MIDTERM("Giữa kỳ", 2),
    FINAL("Cuối kỳ", 3);

    private final String label;
    private final int weight;
}
