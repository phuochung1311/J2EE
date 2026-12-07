package com.school.management.service;

import com.school.management.config.AiProperties;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HashMap;
import java.util.Map;

/**
 * Chống lạm dụng AI: mỗi GVCN tối đa {@code maxPerMinute} lần/phút, cả hệ thống tối đa {@code maxPerDay} lần/ngày.
 * Đếm trong bộ nhớ (đủ cho 1 máy chủ). Lượt dùng lại nhận xét trong cache không bị tính.
 */
@Component
public class AiRateLimiter {

    public enum Decision { OK, USER_MINUTE_LIMIT, DAILY_LIMIT }

    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final AiProperties props;
    private final Clock clock;
    private final Map<Integer, Deque<Instant>> perUser = new HashMap<>();
    private LocalDate day;
    private int usedToday;

    @Autowired
    public AiRateLimiter(AiProperties props) {
        this(props, Clock.systemUTC());
    }

    AiRateLimiter(AiProperties props, Clock clock) {
        this.props = props;
        this.clock = clock;
    }

    /** Xin 1 lượt gọi AI cho người dùng userId. Trả OK thì lượt đã được tính. */
    public synchronized Decision tryAcquire(Integer userId) {
        Instant now = clock.instant();
        LocalDate today = LocalDate.ofInstant(now, ZONE);
        if (!today.equals(day)) {
            day = today;
            usedToday = 0;
        }
        if (usedToday >= props.maxPerDay()) {
            return Decision.DAILY_LIMIT;
        }
        Deque<Instant> calls = perUser.computeIfAbsent(userId, k -> new ArrayDeque<>());
        Instant windowStart = now.minusSeconds(60);
        while (!calls.isEmpty() && !calls.peekFirst().isAfter(windowStart)) {
            calls.pollFirst();
        }
        if (calls.size() >= props.maxPerMinute()) {
            return Decision.USER_MINUTE_LIMIT;
        }
        calls.addLast(now);
        usedToday++;
        return Decision.OK;
    }

    public synchronized int usedToday() {
        return usedToday;
    }
}
