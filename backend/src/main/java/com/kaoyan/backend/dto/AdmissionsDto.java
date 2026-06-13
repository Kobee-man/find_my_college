package com.kaoyan.backend.dto;

import java.util.List;

/**
 * 录取数据响应 DTO,对齐契约
 * GET /api/universities/{id}/admissions 的 { trend, offerings }
 */
public record AdmissionsDto(
        List<ScorePointDto> trend,
        List<OfferingDto> offerings
) {
}
