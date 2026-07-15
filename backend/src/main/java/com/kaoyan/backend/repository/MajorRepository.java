package com.kaoyan.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.kaoyan.backend.entity.Major;

/**
 * 专业仓库。管理员录入时按 (name + degreeType) 定位已有专业,没有则新建。
 */
public interface MajorRepository extends JpaRepository<Major, Long> {

    /** 按专业名 + 学位类型精确查找(录入时用于找/建) */
    Optional<Major> findByNameAndDegreeType(String name, String degreeType);
}
