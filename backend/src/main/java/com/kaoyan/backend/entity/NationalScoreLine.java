package com.kaoyan.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * 考研国家线(学科门类总分基准线),映射 national_score_line 表(V4)。
 * 维度:(年份, 学科门类, 学位类型) → 总分线。多源加权仲裁结果。
 */
@Getter
@Setter
@Entity
@Table(name = "national_score_line")
public class NationalScoreLine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Short year;

    private String discipline;     // 学科门类:工学/经济学/计算机...

    @Column(name = "degree_type")
    private String degreeType;     // 学术学位 / 专业学位

    @Column(name = "total_line")
    private Short totalLine;       // 总分线

    private Boolean verified;
}
