package com.kaoyan.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * 专业(学科目录),映射 major 表。与具体学校解耦。
 */
@Getter
@Setter
@Entity
@Table(name = "major")
public class Major {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "discipline_code")
    private String disciplineCode;

    private String name;          // 计算机科学与技术

    @Column(name = "degree_type")
    private String degreeType;    // 学硕 / 专硕

    private String category;
}
