package com.school.management.repository;

import com.school.management.entity.Student;
import com.school.management.entity.StudentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface StudentRepository extends JpaRepository<Student, Integer> {

    boolean existsByStudentCode(String studentCode);

    List<Student> findBySchoolClass_IdOrderByFullNameAsc(Integer classId);

    List<Student> findBySchoolClass_IdAndStatus(Integer classId, StudentStatus status);

    List<Student> findByStatus(StudentStatus status);

    long countByStatus(StudentStatus status);

    long countBySchoolClass_Id(Integer classId);

    @Query(value = """
            SELECT s FROM Student s LEFT JOIN FETCH s.schoolClass c
            WHERE (:classId IS NULL OR c.id = :classId)
              AND (:unassigned = false OR c IS NULL)
              AND (:status IS NULL OR s.status = :status)
              AND (:keyword IS NULL OR LOWER(s.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """,
            countQuery = """
            SELECT COUNT(s) FROM Student s LEFT JOIN s.schoolClass c
            WHERE (:classId IS NULL OR c.id = :classId)
              AND (:unassigned = false OR c IS NULL)
              AND (:status IS NULL OR s.status = :status)
              AND (:keyword IS NULL OR LOWER(s.fullName) LIKE LOWER(CONCAT('%', :keyword, '%'))
                   OR LOWER(s.studentCode) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    Page<Student> search(@Param("classId") Integer classId, @Param("unassigned") boolean unassigned,
                         @Param("status") StudentStatus status, @Param("keyword") String keyword, Pageable pageable);

    boolean existsByStudentCodeIgnoreCase(String studentCode);

    long countBySchoolClass_IdAndStatus(Integer classId, StudentStatus status);

    /** [classId, số học sinh đang học] cho mọi lớp. */
    @Query("""
            SELECT s.schoolClass.id, COUNT(s) FROM Student s
            WHERE s.schoolClass IS NOT NULL AND s.status = com.school.management.entity.StudentStatus.STUDYING
            GROUP BY s.schoolClass.id
            """)
    List<Object[]> countStudyingByClass();

    @Query("SELECT s.studentCode FROM Student s WHERE s.studentCode LIKE 'HS%'")
    List<String> findGeneratedCodes();

}
