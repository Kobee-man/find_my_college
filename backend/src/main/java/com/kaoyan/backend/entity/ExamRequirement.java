package com.kaoyan.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * 考试科目,映射 exam_requirements 表。
 */
@Getter
@Setter
@Entity
@Table(name = "exam_requirements")
public class ExamRequirement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "offering_id")
    private Long offeringId;

    private Short year;

    @Column(name = "subject_code")
    private String subjectCode;   // 101 / 408

    @Column(name = "subject_name")
    private String subjectName;

    @Column(name = "subject_type")
    private String subjectType;   // 公共课 / 专业课
}
