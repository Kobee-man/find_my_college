package com.kaoyan.backend.service;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;
import com.kaoyan.backend.common.BusinessException;
import com.kaoyan.backend.dto.AdmissionsDto;
import com.kaoyan.backend.dto.OfferingDto;
import com.kaoyan.backend.dto.ScorePointDto;
import com.kaoyan.backend.entity.AdmissionData;
import com.kaoyan.backend.repository.AdmissionDataRepository;
import com.kaoyan.backend.repository.UniversityRepository;
import lombok.RequiredArgsConstructor;

/**
 * 录取数据服务:组装详情页的趋势折线 + 招生专业表。
 */
@Service
@RequiredArgsConstructor
public class AdmissionService {

    /** 趋势默认看计算机学硕 */
    private static final Long CS_MAJOR_ID = 1L;
    /** 专业表展示年份(MVP 固定 2024) */
    private static final short TABLE_YEAR = 2024;

    private final AdmissionDataRepository admissionRepo;
    private final UniversityRepository universityRepo;

    /**
     * 某校录取数据:趋势(指定专业逐年)+ 当年招生专业表。
     * 对应 GET /api/universities/{id}/admissions
     */
    public AdmissionsDto byUniversity(Long universityId) {
        if (!universityRepo.existsById(universityId)) {
            throw BusinessException.notFound("院校不存在");
        }

        // 趋势:计算机学硕逐年复试线
        List<ScorePointDto> trend = admissionRepo.findTrend(universityId, CS_MAJOR_ID).stream()
                .filter(a -> a.getScoreLineTotal() != null)
                .map(a -> new ScorePointDto(a.getYear(), a.getScoreLineTotal()))
                .toList();

        // 专业表:当年全部招生专业
        List<OfferingDto> offerings =
                admissionRepo.findByUniversityAndYear(universityId, TABLE_YEAR).stream()
                        .map(this::toOffering)
                        .toList();

        return new AdmissionsDto(trend, offerings);
    }

    private OfferingDto toOffering(AdmissionData a) {
        var offering = a.getOffering();
        var major = offering.getMajor();
        return new OfferingDto(
                major.getName(),
                offering.getCollegeName(),
                major.getDegreeType(),
                a.getScoreLineTotal() == null ? null : a.getScoreLineTotal().intValue(),
                a.getPlanCount(),
                formatRatio(a.getApplyAdmitRatio()));
    }

    private String formatRatio(BigDecimal ratio) {
        if (ratio == null) return "—";
        return ratio.stripTrailingZeros().toPlainString() + ":1";
    }
}
