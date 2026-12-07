package com.school.management.repository;

import com.school.management.entity.Fee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeeRepository extends JpaRepository<Fee, Integer> {
    List<Fee> findAllByOrderByCreatedAtDesc();

    @org.springframework.data.jpa.repository.Query(
            "SELECT f FROM Fee f WHERE f.schoolClass IS NULL OR f.schoolClass.id = :classId ORDER BY f.createdAt DESC")
    List<Fee> findApplicableToClass(@org.springframework.data.repository.query.Param("classId") Integer classId);

    boolean existsBySchoolClass_Id(Integer classId);
}
