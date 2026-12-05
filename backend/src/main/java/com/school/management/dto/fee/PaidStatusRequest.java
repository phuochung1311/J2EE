package com.school.management.dto.fee;

import jakarta.validation.constraints.NotNull;

/** Admin xác nhận đã thu tiền mặt (paid = true) hoặc hủy xác nhận (paid = false). */
public record PaidStatusRequest(@NotNull Boolean paid) {
}
