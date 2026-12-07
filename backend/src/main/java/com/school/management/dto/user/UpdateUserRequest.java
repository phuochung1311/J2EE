package com.school.management.dto.user;

import com.school.management.entity.Gender;
import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record UpdateUserRequest(
        @NotBlank(message = "{validation.email.required}") @Email(message = "{validation.email.invalid}") @Size(max = 120) String email,
        @NotBlank(message = "{validation.fullName.required}") @Size(max = 100) String fullName,
        @Pattern(regexp = "^$|^0\\d{9,10}$", message = "{validation.phone.invalid}") String phone,
        Gender gender,
        LocalDate dob,
        @Size(max = 255) String address
) {
}
