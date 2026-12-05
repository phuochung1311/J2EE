package com.school.management.service;

import com.school.management.repository.StudentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Sinh mã học sinh kế tiếp dạng HS0001, HS0002... (dựa trên số lớn nhất đang có). */
@Component
@RequiredArgsConstructor
public class StudentCodeGenerator {

    private final StudentRepository studentRepository;

    public String next() {
        return format(currentMax() + 1);
    }

    /** Số lớn nhất trong các mã dạng HS + số. */
    public int currentMax() {
        int max = 0;
        for (String code : studentRepository.findGeneratedCodes()) {
            String digits = code.substring(2);
            if (!digits.isEmpty() && digits.chars().allMatch(Character::isDigit) && digits.length() < 9) {
                max = Math.max(max, Integer.parseInt(digits));
            }
        }
        return max;
    }

    public static String format(int number) {
        return String.format("HS%04d", number);
    }
}
