package com.kaoyan.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * 招生专业(某校-某专业-某院系),映射 major_offering 表。
 * 跨年份稳定标识,年度数据挂在 AdmissionData 上。
 * 用 @ManyToOne 关联校与专业,方便查询时带出。
 */
@Getter
@Setter
@Entity
@Table(name = "major_offering")
public class MajorOffering {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** 所属院校。LAZY 避免无谓加载 */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "university_id")
    private University university;

    /** 对应专业 */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "major_id")
    private Major major;

    @Column(name = "college_name")
    private String collegeName;   // 开设院系

    private String direction;     // 研究方向

    @Column(name = "study_mode")
    private String studyMode;     // 全日制 / 非全日制
}
