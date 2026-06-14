package com.kaoyan.backend.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.kaoyan.backend.entity.NationalScoreLine;

/** 国家线仓库 */
public interface NationalScoreLineRepository
        extends JpaRepository<NationalScoreLine, Long> {

    /**
     * 按学科门类(模糊)+ 可选年份查国家线,年份降序。
     * discipline 传"工学"可匹配学硕/专硕的工学相关门类。
     */
    @Query("""
            SELECT n FROM NationalScoreLine n
            WHERE n.discipline LIKE %:discipline%
              AND (:year IS NULL OR n.year = :year)
            ORDER BY n.year DESC, n.degreeType
            """)
    List<NationalScoreLine> findByDiscipline(@Param("discipline") String discipline,
                                             @Param("year") Short year);
}
