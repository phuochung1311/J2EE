package com.school.management.service;

import com.school.management.i18n.Messages;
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

    /** Nhãn tiếng Việt: API vẫn trả nhãn này (frontend tự dịch), email và dữ liệu cũ dùng tiếng Việt. */
    private final String label;
    private final double min;

    /** Đổi nhãn tiếng Việt sang ngôn ngữ của request (dùng khi xuất Excel). null = chưa đủ điểm. */
    public static String localize(String label) {
        if (label == null) {
            return Messages.get("export.incomplete");
        }
        for (Ranking r : values()) {
            if (r.label.equals(label)) {
                return Messages.get("ranking." + r.name());
            }
        }
        return label;
    }
}
