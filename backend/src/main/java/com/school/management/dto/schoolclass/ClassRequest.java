package com.school.management.dto.schoolclass;

import jakarta.validation.constraints.*;

public record ClassRequest(
        @NotBlank(message = "{validation.className.required}")
        @Pattern(regexp = "^\\s*1[0-2][A-Za-z]\\d{1,2}\\s*$", message = "{validation.className.pattern}")
        String name,
        @NotNull(message = "{validation.grade.required}")
        @Min(value = 10, message = "{validation.grade.range}")
        @Max(value = 12, message = "{validation.grade.range}")
        Integer gradeLevel,
        /** NULL = chưa có GVCN. */
        Integer homeroomTeacherId
) {
}
