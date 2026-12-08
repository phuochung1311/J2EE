package com.school.management.dto.score;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

public record SaveScoresRequest(
        @NotNull(message = "{validation.subject.required}") Integer subjectId,
        @NotEmpty(message = "{validation.scores.notEmpty}") List<@Valid ScoreEntry> entries
) {
}
