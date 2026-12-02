package com.kaoyan.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.kaoyan.backend.entity.MajorOffering;

/**
 * 招生专业(校-专业-院系)仓库。
 * 管理员录取数据录入时按 (university, major, college) 定位或新建 offering。
 */
public interface MajorOfferingRepository extends JpaRepository<MajorOffering, Long> {

    /** 按校 + 专业 + 院系定位唯一 offering */
    @Query("""
            SELECT o FROM MajorOffering o
            WHERE o.university.id = :universityId
              AND o.major.id = :majorId
              AND o.collegeName = :college
            """)
    Optional<MajorOffering> findByUniversityMajorCollege(@Param("universityId") Long universityId,
                                                         @Param("majorId") Long majorId,
                                                         @Param("college") String college);
}
