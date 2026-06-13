package com.kaoyan.backend.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import com.kaoyan.backend.entity.AppUser;

/** 用户仓库 */
public interface UserRepository extends JpaRepository<AppUser, Long> {

    /** 按用户名查(登录用) */
    Optional<AppUser> findByUsername(String username);

    /** 按邮箱查(登录可用邮箱) */
    Optional<AppUser> findByEmail(String email);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);
}
