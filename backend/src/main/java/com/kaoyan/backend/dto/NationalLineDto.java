package com.kaoyan.backend.dto;

/**
 * 国家线项:年份 + 学科门类 + 学位类型 + 总分线。
 * 用于 GET /api/national-lines。
 */
public record NationalLineDto(
        Short year,
        String discipline,
        String degreeType,
        Short totalLine
) {
}
