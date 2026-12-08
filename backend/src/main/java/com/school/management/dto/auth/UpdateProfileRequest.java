package com.school.management.dto.auth;

import com.school.management.entity.Gender;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record UpdateProfileRequest(
        @NotBlank(message = "{validation.fullName.required}") @Size(max = 100) String fullName,
        @Pattern(regexp = "^$|^0\\d{9,10}$", message = "{validation.phone.invalid}") String phone,
        Gender gender,
        LocalDate dob,
        @Size(max = 255) String address
) {
}
