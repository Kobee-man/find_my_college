package com.kaoyan.backend.service;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import com.kaoyan.backend.common.BusinessException;
import com.kaoyan.backend.dto.*;
import com.kaoyan.backend.entity.*;
import com.kaoyan.backend.repository.*;
import lombok.RequiredArgsConstructor;

/**
 * 院校业务服务。
 * 负责把实体聚合成对齐契约的 DTO,并计算派生字段
 * (计算机学科评估 / 报录比 / 复试线 / 竞争度)。
 */
@Service
@RequiredArgsConstructor
public class UniversityService {

    /** 计算机科学与技术(学硕)的 major_id,列表页派生指标以它为准 */
    private static final Long CS_MAJOR_ID = 1L;

    private final UniversityRepository universityRepo;
    private final AdmissionDataRepository admissionRepo;
    private final DisciplineAssessmentRepository assessmentRepo;

    /** 列表 / 搜索:分页返回院校,附计算机派生指标 */
    public Page<UniversityDto> search(String q, String region, String tag, int page, int size) {
        // Spring 分页从 0 起,对外从 1 起
        Page<University> result =
                universityRepo.search(blankToNull(q), blankToNull(region), blankToNull(tag),
                        PageRequest.of(Math.max(page - 1, 0), size));
        return result.map(this::toDtoWithDerived);
    }

    /** 详情:单所院校 */
    public UniversityDto detail(Long id) {
        University u = universityRepo.findById(id)
                .orElseThrow(() -> BusinessException.notFound("院校不存在"));
        return toDtoWithDerived(u);
    }

    /** 相近院校:同地区,排除自身 */
    public List<UniversityDto> similar(Long id, int limit) {
        University u = universityRepo.findById(id)
                .orElseThrow(() -> BusinessException.notFound("院校不存在"));
        return universityRepo
                .findByRegionAndIdNot(u.getRegion(), id, PageRequest.of(0, limit))
                .stream().map(this::toDtoWithDerived).toList();
    }

    /** 学科评估列表 */
    public List<AssessmentDto> assessment(Long id) {
        if (!universityRepo.existsById(id)) {
            throw BusinessException.notFound("院校不存在");
        }
        return assessmentRepo.findByUniversityId(id).stream()
                .map(a -> new AssessmentDto(a.getDisciplineName(), a.getGrade()))
                .toList();
    }

    /** 按专业反查学校:学科名模糊 + 可选层次,按评估等级降序。 */
    public List<DisciplineSchoolDto> searchByDiscipline(String name, String tag) {
        if (name == null || name.isBlank()) {
            return List.of();
        }
        return assessmentRepo.searchSchoolsByDiscipline(name, blankToNull(tag)).stream()
                .map(this::toDisciplineSchoolDto)
                .toList();
    }

    /** 去重学科名列表(供前端联想)。 */
    public List<String> disciplineNames() {
        return assessmentRepo.distinctDisciplineNames();
    }

    @SuppressWarnings("unchecked")
    private DisciplineSchoolDto toDisciplineSchoolDto(Object[] r) {
        // 列序对齐 Repository 查询:id,name,short_name,crest_color,city,region,level_tags,discipline_name,grade,round
        List<String> tags = toStringList(r[6]);
        return new DisciplineSchoolDto(
                ((Number) r[0]).longValue(),
                (String) r[1], (String) r[2], (String) r[3],
                (String) r[4], (String) r[5], tags,
                (String) r[7], (String) r[8], (String) r[9]);
    }

    /** PG varchar[] 经 JDBC 可能是 java.sql.Array / String[] / String,统一成 List。 */
    private List<String> toStringList(Object arr) {
        if (arr == null) return List.of();
        try {
            if (arr instanceof java.sql.Array a) {
                Object inner = a.getArray();
                if (inner instanceof Object[] objs) {
                    return java.util.Arrays.stream(objs).map(String::valueOf).toList();
                }
            }
            if (arr instanceof Object[] objs) {
                return java.util.Arrays.stream(objs).map(String::valueOf).toList();
            }
            // 兜底:形如 {985,211} 的字符串
            String s = arr.toString().replaceAll("[{}]", "");
            return s.isBlank() ? List.of() : List.of(s.split(","));
        } catch (Exception e) {
            return List.of();
        }
    }

    // —— 内部:把院校实体补上计算机派生指标后转 DTO ——
    private UniversityDto toDtoWithDerived(University u) {
        AdmissionData latest = admissionRepo.findLatest(u.getId(), CS_MAJOR_ID);
        String ratio = latest == null ? "—" : formatRatio(latest.getApplyAdmitRatio());
        Integer line = latest == null ? null
                : latest.getScoreLineTotal() == null ? null : latest.getScoreLineTotal().intValue();
        String premium = latest == null ? "—" : derivePremium(latest.getApplyAdmitRatio());
        String grade = csGrade(u.getId());
        return UniversityDto.from(u, grade, ratio, line, premium);
    }

    /** 取该校计算机学科评估等级;无则返回 — */
    private String csGrade(Long universityId) {
        return assessmentRepo.findByUniversityId(universityId).stream()
                .filter(a -> a.getDisciplineName() != null
                        && a.getDisciplineName().contains("计算机"))
                .map(DisciplineAssessment::getGrade)
                .findFirst().orElse("—");
    }

    /** 报录比 14.0 → "14:1" */
    private String formatRatio(BigDecimal ratio) {
        if (ratio == null) return "—";
        return ratio.stripTrailingZeros().toPlainString() + ":1";
    }

    /** 由报录比推断竞争度档位 */
    private String derivePremium(BigDecimal ratio) {
        if (ratio == null) return "—";
        double r = ratio.doubleValue();
        if (r >= 14) return "极高";
        if (r >= 11) return "较高";
        if (r >= 8) return "中等";
        return "较低";
    }

    private String blankToNull(String s) {
        return (s == null || s.isBlank() || "全部".equals(s)) ? null : s;
    }
}
