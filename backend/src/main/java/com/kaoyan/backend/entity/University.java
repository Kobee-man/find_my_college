package com.kaoyan.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * 院校实体,映射 university 表。
 * 字段对齐 docs/09-api-contract.md 的 University 模型。
 */
@Getter
@Setter
@Entity
@Table(name = "university")
public class University {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String code;          // 院校代码 10001
    private String name;          // 北京大学

    @Column(name = "name_en")
    private String nameEn;        // Peking University

    @Column(name = "short_name")
    private String shortName;     // 简称单字「北」

    @Column(name = "crest_color")
    private String crestColor;    // 校徽品牌色 #RRGGBB

    private String province;
    private String city;
    private String region;        // 华北 / 华东 …

    /** PostgreSQL 文本数组 varchar[],映射成 String[] */
    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "level_tags", columnDefinition = "varchar[]")
    private String[] levelTags;   // {985,211,双一流}

    private String type;          // 综合 / 理工

    @Column(name = "is_autonomous")
    private Boolean autonomous;   // 是否 34 所自划线

    @Column(name = "enroll_total")
    private Integer enrollTotal;  // 年招生规模

    @Column(columnDefinition = "text")
    private String intro;
}
