package com.kaoyan.backend.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * 管理员数据管理 DTO 集合。
 * 对齐 docs/07-backend-api.md 的 /api/admin/* 接口,仅 ADMIN 可调。
 * 数值规则与离线脚本 scripts/import_admissions 保持一致(分数 0-500,人数非负)。
 */
public final class AdminDtos {

    private AdminDtos() {}

    /**
     * 录取数据录入请求。管理员填业务字段,后端按
     * (univCode + majorName + degreeType + college) 定位或创建 offering,
     * 再 upsert 到 admission_data(该年一行,verified=TRUE 直接展示)。
     *
     * <p>数值字段用包装类型:null 表示"该项无数据",不写 0(避免污染统计)。
     */
    public record AdmissionUpsertRequest(
            @NotBlank(message = "院校代码不能为空") String univCode,
            @NotBlank(message = "专业名不能为空") String majorName,
            @NotBlank(message = "学位类型不能为空(学硕/专硕)") String degreeType,
            @NotBlank(message = "开设院系不能为空") String college,
            @NotNull(message = "年份不能为空")
            @Min(value = 2000, message = "年份不合理")
            @Max(value = 2100, message = "年份不合理") Short year,

            @Min(value = 0, message = "复试线不能为负")
            @Max(value = 500, message = "复试线总分不超过 500") Short scoreLineTotal,
            @Min(value = 0, message = "计划招生数不能为负") Integer planCount,
            @Min(value = 0, message = "报名人数不能为负") Integer appliedCount,
            @Min(value = 0, message = "录取人数不能为负") Integer enrolledCount,
            @Min(value = 0, message = "推免人数不能为负") Integer recommendedCnt,
            /** 报录比:留空则由 applied/enrolled 派生 */
            BigDecimal applyAdmitRatio,
            /** 来源说明,溯源凭证,必填 */
            @NotBlank(message = "来源说明不能为空(务必可追溯)") String sourceNote
    ) {}

    /** 录入结果:回传落库的关键 id 与最终动作,便于前端确认 */
    public record AdmissionUpsertResponse(
            Long admissionId,
            Long offeringId,
            Long universityId,
            Long majorId,
            String action,          // "created" | "updated"
            BigDecimal applyAdmitRatio,
            boolean verified
    ) {}
}
