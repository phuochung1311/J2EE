package com.school.management.service;

import com.school.management.entity.ScoreType;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collection;
import java.util.Map;
import java.util.Objects;

/**
 * Công thức điểm (giữ như đồ án cũ):
 * - Điểm TB môn = tổng (điểm x hệ số) / tổng hệ số của các cột đã có điểm.
 *   Hệ số: 15 phút x1, 1 tiết x2, giữa kỳ x2, cuối kỳ x3.
 * - Điểm TB học kỳ = trung bình cộng điểm TB các môn.
 * - Xếp loại theo điểm TB học kỳ.
 */
public final class ScoreCalculator {

    private ScoreCalculator() {
    }

    public static BigDecimal subjectAverage(Map<ScoreType, BigDecimal> scores) {
        BigDecimal sum = BigDecimal.ZERO;
        int weights = 0;
        for (var e : scores.entrySet()) {
            if (e.getValue() != null) {
                sum = sum.add(e.getValue().multiply(BigDecimal.valueOf(e.getKey().getWeight())));
                weights += e.getKey().getWeight();
            }
        }
        return weights == 0 ? null : sum.divide(BigDecimal.valueOf(weights), 2, RoundingMode.HALF_UP);
    }

    /** null nếu chưa môn nào có điểm. */
    public static BigDecimal semesterAverage(Collection<BigDecimal> subjectAverages) {
        var values = subjectAverages.stream().filter(Objects::nonNull).toList();
        if (values.isEmpty()) {
            return null;
        }
        BigDecimal sum = values.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
        return sum.divide(BigDecimal.valueOf(values.size()), 2, RoundingMode.HALF_UP);
    }

    public static Ranking ranking(BigDecimal average) {
        if (average == null) {
            return null;
        }
        double v = average.doubleValue();
        for (Ranking r : Ranking.values()) {
            if (v >= r.getMin()) {
                return r;
            }
        }
        return Ranking.POOR;
    }
}
