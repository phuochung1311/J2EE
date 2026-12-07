package com.school.management.service;

import com.school.management.config.AiProperties;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import static com.school.management.service.AiRateLimiter.Decision.*;
import static org.assertj.core.api.Assertions.assertThat;

/** Giới hạn tần suất gọi AI, dùng đồng hồ giả để không phải chờ thật. */
class AiRateLimiterTest {

    /** Đồng hồ có thể tua. */
    static class FakeClock extends Clock {
        Instant now = Instant.parse("2026-12-06T03:00:00Z"); // 10:00 giờ Việt Nam

        void plus(Duration d) {
            now = now.plus(d);
        }

        @Override
        public java.time.ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    @Test
    @DisplayName("Mỗi GVCN tối đa N lần/phút, sau 1 phút được dùng tiếp")
    void perUserPerMinute() {
        FakeClock clock = new FakeClock();
        AiRateLimiter limiter = new AiRateLimiter(new AiProperties(2, 100, 5), clock);

        assertThat(limiter.tryAcquire(1)).isEqualTo(OK);
        assertThat(limiter.tryAcquire(1)).isEqualTo(OK);
        assertThat(limiter.tryAcquire(1)).isEqualTo(USER_MINUTE_LIMIT);
        assertThat(limiter.tryAcquire(2)).isEqualTo(OK); // người khác không bị ảnh hưởng

        clock.plus(Duration.ofSeconds(61));
        assertThat(limiter.tryAcquire(1)).isEqualTo(OK);
    }

    @Test
    @DisplayName("Cả hệ thống tối đa M lần/ngày, sang ngày mới (giờ Việt Nam) thì reset")
    void dailyLimit() {
        FakeClock clock = new FakeClock();
        AiRateLimiter limiter = new AiRateLimiter(new AiProperties(100, 3, 5), clock);

        assertThat(limiter.tryAcquire(1)).isEqualTo(OK);
        assertThat(limiter.tryAcquire(2)).isEqualTo(OK);
        assertThat(limiter.tryAcquire(3)).isEqualTo(OK);
        assertThat(limiter.tryAcquire(4)).isEqualTo(DAILY_LIMIT);
        assertThat(limiter.usedToday()).isEqualTo(3);

        clock.plus(Duration.ofHours(14)); // 00:00 ngày hôm sau ở Việt Nam
        assertThat(limiter.tryAcquire(4)).isEqualTo(OK);
        assertThat(limiter.usedToday()).isEqualTo(1);
    }

    @Test
    @DisplayName("Bị từ chối thì không bị tính lượt")
    void rejectedDoesNotCount() {
        FakeClock clock = new FakeClock();
        AiRateLimiter limiter = new AiRateLimiter(new AiProperties(1, 100, 5), clock);

        limiter.tryAcquire(1);
        limiter.tryAcquire(1);
        limiter.tryAcquire(1);

        assertThat(limiter.usedToday()).isEqualTo(1);
    }
}
