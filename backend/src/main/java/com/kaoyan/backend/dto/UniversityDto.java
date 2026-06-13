package com.kaoyan.backend.dto;

import java.util.List;
import com.kaoyan.backend.entity.University;

/**
 * 院校 DTO,对齐 docs/09-api-contract.md 的 University 模型。
 * csGrade/csRatio/csLine 是派生字段(由 Service 从 admission + assessment 聚合)。
 */
public record UniversityDto(
        Long id,
        String crest,        // 校徽品牌色
        String shortName,    // 简称单字
        String name,
        String en,
        String city,
        String region,
        String type,
        String code,
        List<String> tags,
        boolean autonomous,
        String csGrade,      // 计算机学科评估
        String csRatio,      // 计算机报录比
        Integer csLine,      // 计算机复试线
        Integer enroll,      // 年招生规模
        String premium,      // 竞争度
        String intro
) {
    /**
     * 由实体 + 派生字段构造。
     * 派生字段(grade/ratio/line/premium)由 Service 计算后传入。
     */
    public static UniversityDto from(University u, String csGrade, String csRatio,
                                     Integer csLine, String premium) {
        return new UniversityDto(
                u.getId(), u.getCrestColor(), u.getShortName(), u.getName(), u.getNameEn(),
                u.getCity(), u.getRegion(), u.getType(), u.getCode(),
                u.getLevelTags() == null ? List.of() : List.of(u.getLevelTags()),
                Boolean.TRUE.equals(u.getAutonomous()),
                csGrade, csRatio, csLine, u.getEnrollTotal(), premium, u.getIntro());
    }
}
