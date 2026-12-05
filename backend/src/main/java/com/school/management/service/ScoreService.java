package com.school.management.service;

import com.school.management.config.AppProperties;
import com.school.management.dto.score.*;
import com.school.management.dto.student.StudentDto;
import com.school.management.dto.subject.SubjectDto;
import com.school.management.entity.*;
import com.school.management.exception.ApiException;
import com.school.management.repository.*;
import com.school.management.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

/** Bảng điểm, điểm trung bình và xếp loại. Phân quyền lớp được kiểm tra ở controller/StudentService. */
@Service
@RequiredArgsConstructor
public class ScoreService {

    private final ScoreRepository scoreRepository;
    private final StudentRepository studentRepository;
    private final SubjectRepository subjectRepository;
    private final SchoolClassRepository classRepository;
    private final UserRepository userRepository;
    private final AppProperties appProperties;

    /** Bảng điểm 1 môn của 1 lớp. */
    @Transactional(readOnly = true)
    public ScoreSheetDto sheet(Integer classId, Integer subjectId) {
        SchoolClass c = findClass(classId);
        Subject subject = findSubject(subjectId);
        Map<Integer, Map<ScoreType, BigDecimal>> byStudent = new HashMap<>();
        for (Score sc : scoreRepository.findByClassAndSubject(classId, subjectId)) {
            byStudent.computeIfAbsent(sc.getStudent().getId(), k -> new EnumMap<>(ScoreType.class))
                    .put(sc.getScoreType(), sc.getValue());
        }
        var rows = students(classId).stream().map(s -> {
            var scores = byStudent.getOrDefault(s.getId(), new EnumMap<>(ScoreType.class));
            return new ScoreRowDto(s.getId(), s.getStudentCode(), s.getFullName(), s.getStatus(), scores,
                    ScoreCalculator.subjectAverage(scores));
        }).toList();
        return new ScoreSheetDto(c.getId(), c.getName(), subject.getId(), subject.getName(), rows);
    }

    /** Lưu điểm 1 môn cho lớp: thêm / sửa / xóa (value = null). */
    @Transactional
    public ScoreSheetDto save(Integer classId, SaveScoresRequest req) {
        Subject subject = findSubject(req.subjectId());
        if (!subject.isActive()) {
            throw ApiException.badRequest("Môn " + subject.getName() + " đã ngừng dạy, không nhập điểm được");
        }
        Map<Integer, Student> students = students(classId).stream()
                .collect(Collectors.toMap(Student::getId, s -> s));
        Map<String, Score> existing = new HashMap<>();
        for (Score sc : scoreRepository.findByClassAndSubject(classId, subject.getId())) {
            existing.put(key(sc.getStudent().getId(), sc.getScoreType()), sc);
        }
        User editor = userRepository.getReferenceById(CurrentUser.get().getId());

        for (ScoreEntry e : req.entries()) {
            Student s = students.get(e.studentId());
            if (s == null) {
                throw ApiException.badRequest("Học sinh (id " + e.studentId() + ") không thuộc lớp này");
            }
            if (s.getStatus() != StudentStatus.STUDYING) {
                throw ApiException.badRequest(s.getFullName() + " không còn đang học nên không nhập điểm được");
            }
            Score current = existing.get(key(s.getId(), e.scoreType()));
            if (e.value() == null) {
                if (current != null) {
                    scoreRepository.delete(current);
                }
            } else if (current == null) {
                scoreRepository.save(Score.builder().student(s).subject(subject).scoreType(e.scoreType())
                        .value(e.value()).updatedBy(editor).build());
            } else if (current.getValue().compareTo(e.value()) != 0) {
                current.setValue(e.value());
                current.setUpdatedBy(editor);
            }
        }
        scoreRepository.flush();
        return sheet(classId, subject.getId());
    }

    /** Tổng hợp cả lớp: TB từng môn đang dạy, TB học kỳ và xếp loại. */
    @Transactional(readOnly = true)
    public ClassSummaryDto summary(Integer classId) {
        SchoolClass c = findClass(classId);
        List<Subject> subjects = subjectRepository.findByActiveTrueOrderByIdAsc();
        Map<Integer, Map<Integer, Map<ScoreType, BigDecimal>>> data = new HashMap<>();
        for (Score sc : scoreRepository.findByClassId(classId)) {
            data.computeIfAbsent(sc.getStudent().getId(), k -> new HashMap<>())
                    .computeIfAbsent(sc.getSubject().getId(), k -> new EnumMap<>(ScoreType.class))
                    .put(sc.getScoreType(), sc.getValue());
        }
        List<ClassSummaryDto.Row> rows = new ArrayList<>();
        Map<String, Long> counts = new LinkedHashMap<>();
        for (Ranking r : Ranking.values()) {
            counts.put(r.getLabel(), 0L);
        }
        counts.put("Chưa đủ điểm", 0L);
        for (Student s : students(classId)) {
            var bySubject = data.getOrDefault(s.getId(), Map.of());
            Map<Integer, BigDecimal> averages = new LinkedHashMap<>();
            int missing = 0;
            for (Subject subject : subjects) {
                BigDecimal avg = ScoreCalculator.subjectAverage(bySubject.getOrDefault(subject.getId(), Map.of()));
                averages.put(subject.getId(), avg);
                if (avg == null) {
                    missing++;
                }
            }
            BigDecimal semester = ScoreCalculator.semesterAverage(averages.values());
            Ranking ranking = missing == 0 ? ScoreCalculator.ranking(semester) : null;
            if (s.getStatus() == StudentStatus.STUDYING) {
                counts.merge(ranking == null ? "Chưa đủ điểm" : ranking.getLabel(), 1L, Long::sum);
            }
            rows.add(new ClassSummaryDto.Row(s.getId(), s.getStudentCode(), s.getFullName(), s.getStatus(), averages,
                    semester, ranking == null ? null : ranking.getLabel(), missing));
        }
        return new ClassSummaryDto(c.getId(), c.getName(), subjects.stream().map(SubjectDto::from).toList(), rows,
                counts);
    }

    /** Kết quả học tập của 1 học sinh (quyền xem đã được kiểm tra trước khi gọi). */
    @Transactional(readOnly = true)
    public StudentReportDto studentReport(Integer studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> ApiException.notFound("Không tìm thấy học sinh"));
        List<Subject> subjects = subjectRepository.findByActiveTrueOrderByIdAsc();
        Map<Integer, Map<ScoreType, BigDecimal>> bySubject = new HashMap<>();
        for (Score sc : scoreRepository.findByStudentIdWithSubject(student.getId())) {
            bySubject.computeIfAbsent(sc.getSubject().getId(), k -> new EnumMap<>(ScoreType.class))
                    .put(sc.getScoreType(), sc.getValue());
        }
        List<StudentReportDto.SubjectResult> results = new ArrayList<>();
        boolean complete = true;
        for (Subject subject : subjects) {
            var scores = bySubject.getOrDefault(subject.getId(), new EnumMap<>(ScoreType.class));
            BigDecimal avg = ScoreCalculator.subjectAverage(scores);
            complete &= avg != null;
            results.add(new StudentReportDto.SubjectResult(subject.getId(), subject.getName(), scores, avg));
        }
        BigDecimal semester = ScoreCalculator.semesterAverage(results.stream()
                .map(StudentReportDto.SubjectResult::average).toList());
        Ranking ranking = complete ? ScoreCalculator.ranking(semester) : null;
        return new StudentReportDto(StudentDto.from(student), appProperties.semesterName(), results, semester,
                ranking == null ? null : ranking.getLabel());
    }

    public List<Student> students(Integer classId) {
        return studentRepository.findBySchoolClass_IdOrderByFullNameAsc(classId).stream()
                .sorted(StudentSort.BY_GIVEN_NAME).toList();
    }

    public SchoolClass findClass(Integer id) {
        return classRepository.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy lớp"));
    }

    private Subject findSubject(Integer id) {
        return subjectRepository.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy môn học"));
    }

    private static String key(Integer studentId, ScoreType type) {
        return studentId + ":" + type;
    }
}
