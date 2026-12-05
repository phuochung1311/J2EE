package com.school.management.repository;

import com.school.management.entity.Score;
import com.school.management.entity.ScoreType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ScoreRepository extends JpaRepository<Score, Integer> {

    List<Score> findByStudent_Id(Integer studentId);

    boolean existsBySubject_Id(Integer subjectId);

    Optional<Score> findByStudent_IdAndSubject_IdAndScoreType(Integer studentId, Integer subjectId, ScoreType type);

    @Query("SELECT sc FROM Score sc JOIN FETCH sc.subject WHERE sc.student.schoolClass.id = :classId")
    List<Score> findByClassId(@Param("classId") Integer classId);

    @Query("SELECT sc FROM Score sc JOIN FETCH sc.subject JOIN FETCH sc.student")
    List<Score> findAllWithRelations();

    @Query("SELECT sc FROM Score sc JOIN FETCH sc.subject WHERE sc.student.id = :studentId")
    List<Score> findByStudentIdWithSubject(@Param("studentId") Integer studentId);

    @Query("SELECT sc FROM Score sc WHERE sc.student.schoolClass.id = :classId AND sc.subject.id = :subjectId")
    List<Score> findByClassAndSubject(@Param("classId") Integer classId, @Param("subjectId") Integer subjectId);
}
