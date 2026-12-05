package com.school.management.repository;

import com.school.management.entity.ParentStudent;
import com.school.management.entity.ParentStudentId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ParentStudentRepository extends JpaRepository<ParentStudent, ParentStudentId> {

    List<ParentStudent> findByParent_Id(Integer parentId);

    List<ParentStudent> findByStudent_Id(Integer studentId);

    boolean existsByParent_IdAndStudent_Id(Integer parentId, Integer studentId);
}
