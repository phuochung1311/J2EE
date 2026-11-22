package com.school.management.repository;

import com.school.management.entity.Fee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface FeeRepository extends JpaRepository<Fee, Integer> {
    List<Fee> findAllByOrderByCreatedAtDesc();
}
