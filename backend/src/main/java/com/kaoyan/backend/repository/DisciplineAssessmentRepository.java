package com.kaoyan.backend.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.kaoyan.backend.entity.DisciplineAssessment;

/** 学科评估仓库 */
public interface DisciplineAssessmentRepository
        extends JpaRepository<DisciplineAssessment, Long> {

    /** 某校全部学科评估 */
    List<DisciplineAssessment> findByUniversityId(Long universityId);

    /**
     * 按专业反查学校:学科名模糊匹配 + 关联 university,可选只看某层次(tag)。
     * 按评估等级降序(A+>A>A->B+...),同级按院校代码。
     * 返回投影列(用于 DisciplineSchoolDto):
     *   univ id/name/short_name/crest_color/city/region/level_tags, discipline_name, grade, round
     */
    @Query(value = """
            SELECT u.id, u.name, u.short_name, u.crest_color, u.city, u.region,
                   u.level_tags, d.discipline_name, d.grade, d.round
            FROM discipline_assessment d
            JOIN university u ON u.id = d.university_id
            WHERE d.discipline_name ILIKE '%' || :name || '%'
              AND (:tag IS NULL OR u.level_tags @> ARRAY[:tag]::varchar[])
            ORDER BY CASE d.grade
                       WHEN 'A+' THEN 1 WHEN 'A' THEN 2 WHEN 'A-' THEN 3
                       WHEN 'B+' THEN 4 WHEN 'B' THEN 5 WHEN 'B-' THEN 6
                       WHEN 'C+' THEN 7 WHEN 'C' THEN 8 WHEN 'C-' THEN 9
                       ELSE 99 END,
                     u.code
            """, nativeQuery = true)
    List<Object[]> searchSchoolsByDiscipline(@Param("name") String name,
                                             @Param("tag") String tag);

    /** 去重的学科名列表(供前端联想/下拉),按名称排序。 */
    @Query(value = "SELECT DISTINCT discipline_name FROM discipline_assessment "
            + "ORDER BY discipline_name", nativeQuery = true)
    List<String> distinctDisciplineNames();
}
