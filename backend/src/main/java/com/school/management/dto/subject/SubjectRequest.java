package com.school.management.dto.subject;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record SubjectRequest(
        @NotBlank(message = "{validation.subjectCode.required}")
        @Pattern(regexp = "^[A-Za-z0-9_]{1,20}$", message = "{validation.subjectCode.pattern}")
        String code,
        @NotBlank(message = "{validation.subjectName.required}") @Size(max = 100) String name,
        Boolean active
) {
}
