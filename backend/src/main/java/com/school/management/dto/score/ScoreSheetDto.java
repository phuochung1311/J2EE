package com.school.management.dto.score;

import java.util.List;

/** Bảng điểm 1 môn của 1 lớp. */
public record ScoreSheetDto(Integer classId, String className, Integer subjectId, String subjectName,
                            List<ScoreRowDto> rows) {
}
