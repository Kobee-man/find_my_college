package com.kaoyan.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * 学科评估,映射 discipline_assessment 表。
 */
@Getter
@Setter
@Entity
@Table(name = "discipline_assessment")
public class DisciplineAssessment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "university_id")
    private Long universityId;

    @Column(name = "discipline_code")
    private String disciplineCode;

    @Column(name = "discipline_name")
    private String disciplineName;

    private String round;     // 第四轮 / 第五轮
    private String grade;     // A+,A,A-,B+…
}
