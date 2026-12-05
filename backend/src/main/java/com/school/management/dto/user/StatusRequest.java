package com.school.management.dto.user;

import jakarta.validation.constraints.NotNull;

public record StatusRequest(@NotNull Boolean enabled) {
}
