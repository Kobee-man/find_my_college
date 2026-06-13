package com.kaoyan.backend.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * 用户实体,映射 app_user 表。
 * 密码以 BCrypt 哈希存储,绝不存明文。
 */
@Getter
@Setter
@Entity
@Table(name = "app_user")
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String username;

    private String email;

    /** BCrypt 哈希,不对外暴露 */
    @Column(name = "password_hash")
    private String passwordHash;

    private String nickname;

    /** 角色:USER / ADMIN */
    private String role = "USER";

    @Column(name = "exam_year")
    private Short examYear;
}
