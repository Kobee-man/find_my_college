package com.kaoyan.backend.dto;

import java.util.List;

/**
 * 按专业反查学校的结果项:学校基本信息 + 该学科评估等级。
 * 用于 GET /api/disciplines/search。
 */
public record DisciplineSchoolDto(
        Long universityId,
        String name,
        String shortName,
        String crest,
        String city,
        String region,
        List<String> tags,
        String discipline,   // 命中的学科名
        String grade,        // 该校该学科评估等级 A+/A/...
        String round         // 评估轮次(第四轮)
) {
}
