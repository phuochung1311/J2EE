package com.school.management.service;

import com.school.management.dto.subject.SubjectDto;
import com.school.management.dto.subject.SubjectRequest;
import com.school.management.entity.Subject;
import com.school.management.exception.ApiException;
import com.school.management.repository.ScoreRepository;
import com.school.management.repository.SubjectRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SubjectService {

    private final SubjectRepository subjectRepository;
    private final ScoreRepository scoreRepository;

    @Transactional(readOnly = true)
    public List<SubjectDto> findAll(boolean activeOnly) {
        var list = activeOnly ? subjectRepository.findByActiveTrueOrderByIdAsc() : subjectRepository.findAll(Sort.by("id"));
        return list.stream().map(SubjectDto::from).toList();
    }

    @Transactional
    public SubjectDto create(SubjectRequest req) {
        String code = req.code().trim().toUpperCase();
        String name = req.name().trim();
        if (subjectRepository.existsByCodeIgnoreCase(code)) {
            throw ApiException.conflict("Mã môn '" + code + "' đã tồn tại");
        }
        if (subjectRepository.existsByNameIgnoreCase(name)) {
            throw ApiException.conflict("Môn '" + name + "' đã tồn tại");
        }
        Subject s = Subject.builder().code(code).name(name).active(req.active() == null || req.active()).build();
        return SubjectDto.from(subjectRepository.save(s));
    }

    @Transactional
    public SubjectDto update(Integer id, SubjectRequest req) {
        Subject s = find(id);
        String code = req.code().trim().toUpperCase();
        String name = req.name().trim();
        if (!s.getCode().equalsIgnoreCase(code) && subjectRepository.existsByCodeIgnoreCase(code)) {
            throw ApiException.conflict("Mã môn '" + code + "' đã tồn tại");
        }
        if (!s.getName().equalsIgnoreCase(name) && subjectRepository.existsByNameIgnoreCase(name)) {
            throw ApiException.conflict("Môn '" + name + "' đã tồn tại");
        }
        s.setCode(code);
        s.setName(name);
        if (req.active() != null) {
            s.setActive(req.active());
        }
        return SubjectDto.from(s);
    }

    @Transactional
    public void delete(Integer id) {
        Subject s = find(id);
        if (scoreRepository.existsBySubject_Id(id)) {
            throw ApiException.conflict("Môn '" + s.getName() + "' đã có điểm nên không xóa được. Hãy chuyển sang 'Ngừng dạy'.");
        }
        subjectRepository.delete(s);
    }

    private Subject find(Integer id) {
        return subjectRepository.findById(id).orElseThrow(() -> ApiException.notFound("Không tìm thấy môn học"));
    }
}
