package com.kaoyan.backend.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import com.kaoyan.backend.entity.ExamRequirement;

/** 考试科目仓库 */
public interface ExamRequirementRepository
        extends JpaRepository<ExamRequirement, Long> {

    /** 某招生单元某年的初试科目 */
    List<ExamRequirement> findByOfferingIdAndYear(Long offeringId, Short year);
}
