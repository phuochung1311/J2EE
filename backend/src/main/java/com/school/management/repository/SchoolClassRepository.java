package com.school.management.repository;

import com.school.management.entity.SchoolClass;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SchoolClassRepository extends JpaRepository<SchoolClass, Integer> {

    boolean existsByNameIgnoreCase(String name);

    Optional<SchoolClass> findByHomeroomTeacher_Id(Integer teacherId);

    List<SchoolClass> findAllByOrderByGradeLevelAscNameAsc();
}
