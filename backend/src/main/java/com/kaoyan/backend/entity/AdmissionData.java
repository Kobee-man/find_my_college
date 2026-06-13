package com.kaoyan.backend.entity;

import java.math.BigDecimal;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * 录取/招生数据,映射 admission_data 表。
 * 年份维度核心表:一行 = 一个招生单元的某一年。
 */
@Getter
@Setter
@Entity
@Table(name = "admission_data")
public class AdmissionData {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "offering_id")
    private MajorOffering offering;

    private Short year;

    @Column(name = "plan_count")
    private Integer planCount;        // 计划招生

    @Column(name = "enrolled_count")
    private Integer enrolledCount;    // 实际录取

    @Column(name = "applied_count")
    private Integer appliedCount;     // 报名人数

    @Column(name = "recommended_cnt")
    private Integer recommendedCnt;   // 推免

    @Column(name = "score_line_total")
    private Short scoreLineTotal;     // 复试/录取总分线

    @Column(name = "apply_admit_ratio")
    private BigDecimal applyAdmitRatio; // 报录比(派生)

    private Boolean verified;         // 人工核验标记
}
