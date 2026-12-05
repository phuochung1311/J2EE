package com.school.management.service;

import com.school.management.entity.Student;

import java.text.Collator;
import java.util.Comparator;
import java.util.Locale;

/** Sắp xếp học sinh theo kiểu sổ điểm Việt Nam: theo tên (từ cuối), rồi họ đệm. */
public final class StudentSort {

    private static final Collator VI = Collator.getInstance(Locale.forLanguageTag("vi-VN"));

    public static final Comparator<Student> BY_GIVEN_NAME = Comparator
            .comparing((Student s) -> givenName(s.getFullName()), VI)
            .thenComparing(Student::getFullName, VI)
            .thenComparing(Student::getStudentCode);

    private StudentSort() {
    }

    public static String givenName(String fullName) {
        String trimmed = fullName == null ? "" : fullName.trim();
        int i = trimmed.lastIndexOf(' ');
        return i < 0 ? trimmed : trimmed.substring(i + 1);
    }
}
