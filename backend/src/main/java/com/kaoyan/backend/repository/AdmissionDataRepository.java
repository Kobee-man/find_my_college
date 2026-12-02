package com.kaoyan.backend.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.kaoyan.backend.entity.AdmissionData;

/**
 * 录取数据仓库。
 * 查询时按院校 + 专业过滤,JOIN offering 取关联。
 */
public interface AdmissionDataRepository extends JpaRepository<AdmissionData, Long> {

    /** 某校某专业的逐年数据(趋势图用),按年份升序 */
    @Query("""
            SELECT a FROM AdmissionData a
            JOIN a.offering o
            WHERE o.university.id = :universityId
              AND o.major.id = :majorId
            ORDER BY a.year ASC
            """)
    List<AdmissionData> findTrend(@Param("universityId") Long universityId,
                                  @Param("majorId") Long majorId);

    /** 某校指定年份的全部招生专业数据(详情页表格用) */
    @Query("""
            SELECT a FROM AdmissionData a
            JOIN FETCH a.offering o
            JOIN FETCH o.major
            WHERE o.university.id = :universityId
              AND a.year = :year
            ORDER BY a.scoreLineTotal DESC
            """)
    List<AdmissionData> findByUniversityAndYear(@Param("universityId") Long universityId,
                                                @Param("year") Short year);

    /** 某校某专业最新一年数据(列表页展示报录比/分数线) */
    @Query("""
            SELECT a FROM AdmissionData a
            JOIN a.offering o
            WHERE o.university.id = :universityId
              AND o.major.id = :majorId
            ORDER BY a.year DESC
            LIMIT 1
            """)
    AdmissionData findLatest(@Param("universityId") Long universityId,
                             @Param("majorId") Long majorId);

    /** 管理员录入:按 offering + year 定位既有行(存在则更新,否则新建) */
    java.util.Optional<AdmissionData> findByOfferingIdAndYear(Long offeringId, Short year);
}
