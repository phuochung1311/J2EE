package com.school.management.service;

import com.school.management.entity.ScoreType;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class ScoreCalculatorTest {

    private static Map<ScoreType, BigDecimal> scores(String regular, String test45, String mid, String fin) {
        Map<ScoreType, BigDecimal> m = new EnumMap<>(ScoreType.class);
        if (regular != null) m.put(ScoreType.REGULAR, new BigDecimal(regular));
        if (test45 != null) m.put(ScoreType.TEST_45, new BigDecimal(test45));
        if (mid != null) m.put(ScoreType.MIDTERM, new BigDecimal(mid));
        if (fin != null) m.put(ScoreType.FINAL, new BigDecimal(fin));
        return m;
    }

    @Test
    void weightedAverageOfAllColumns() {
        // (8*1 + 7*2 + 6*2 + 9*3) / 8 = 61/8 = 7.625 -> 7.63
        assertEquals(new BigDecimal("7.63"), ScoreCalculator.subjectAverage(scores("8", "7", "6", "9")));
    }

    @Test
    void averageUsesOnlyColumnsThatHaveScores() {
        // (8*1 + 5*3) / 4 = 5.75
        assertEquals(new BigDecimal("5.75"), ScoreCalculator.subjectAverage(scores("8", null, null, "5")));
        assertNull(ScoreCalculator.subjectAverage(scores(null, null, null, null)));
    }

    @Test
    void semesterAverageIgnoresMissingSubjects() {
        assertEquals(new BigDecimal("7.50"),
                ScoreCalculator.semesterAverage(Arrays.asList(new BigDecimal("8"), null, new BigDecimal("7"))));
        assertNull(ScoreCalculator.semesterAverage(List.of()));
    }

    @Test
    void rankingThresholds() {
        assertEquals(Ranking.EXCELLENT, ScoreCalculator.ranking(new BigDecimal("9.00")));
        assertEquals(Ranking.GOOD, ScoreCalculator.ranking(new BigDecimal("8.99")));
        assertEquals(Ranking.FAIR, ScoreCalculator.ranking(new BigDecimal("6.50")));
        assertEquals(Ranking.AVERAGE, ScoreCalculator.ranking(new BigDecimal("6.49")));
        assertEquals(Ranking.WEAK, ScoreCalculator.ranking(new BigDecimal("3.50")));
        assertEquals(Ranking.POOR, ScoreCalculator.ranking(new BigDecimal("3.49")));
        assertNull(ScoreCalculator.ranking(null));
    }
}
