package com.kaoyan.backend.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.kaoyan.backend.entity.DisciplineAssessment;

/** 学科评估仓库 */
public interface DisciplineAssessmentRepository
        extends JpaRepository<DisciplineAssessment, Long> {

    /** 某校全部学科评估 */
    List<DisciplineAssessment> findByUniversityId(Long universityId);
}
