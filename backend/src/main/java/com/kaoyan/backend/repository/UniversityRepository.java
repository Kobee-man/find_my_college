package com.kaoyan.backend.repository;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.kaoyan.backend.entity.University;

/**
 * 院校仓库。
 * 列表查询支持按关键词 + 地区过滤;标签过滤因 PG 数组,用原生 SQL。
 */
public interface UniversityRepository extends JpaRepository<University, Long> {

    /**
     * 列表搜索:关键词模糊匹配校名(null 时不限),地区精确匹配(null 时不限)。
     * 标签过滤用 PG 的数组包含运算符 @>,tag 为 null 时跳过该条件。
     */
    @Query(value = """
            SELECT * FROM university u
            WHERE (:q IS NULL OR u.name ILIKE '%' || :q || '%')
              AND (:region IS NULL OR u.region = :region)
              AND (:tag IS NULL OR u.level_tags @> ARRAY[:tag]::varchar[])
            ORDER BY u.id
            """,
            countQuery = """
            SELECT count(*) FROM university u
            WHERE (:q IS NULL OR u.name ILIKE '%' || :q || '%')
              AND (:region IS NULL OR u.region = :region)
              AND (:tag IS NULL OR u.level_tags @> ARRAY[:tag]::varchar[])
            """,
            nativeQuery = true)
    Page<University> search(@Param("q") String q,
                            @Param("region") String region,
                            @Param("tag") String tag,
                            Pageable pageable);

    /** 相近院校:同地区、排除自身 */
    List<University> findByRegionAndIdNot(String region, Long id, Pageable pageable);

    /** 按院校代码定位(管理员录入时校验代码存在) */
    java.util.Optional<University> findByCode(String code);
}
