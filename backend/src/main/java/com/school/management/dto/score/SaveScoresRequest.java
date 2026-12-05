package com.school.management.dto.score;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record SaveScoresRequest(
        @NotNull(message = "Vui lòng chọn môn học") Integer subjectId,
        @NotEmpty(message = "Không có điểm nào để lưu") List<@Valid ScoreEntry> entries
) {
}
