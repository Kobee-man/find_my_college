package com.kaoyan.backend.dto;

/**
 * 招生专业行 DTO,对齐契约 Offering
 * { major, college, degree, line, plan, ratio }
 */
public record OfferingDto(
        String major,
        String college,
        String degree,
        Integer line,
        Integer plan,
        String ratio
) {
}
