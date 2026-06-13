package com.kaoyan.backend.service;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import com.kaoyan.backend.common.BusinessException;
import com.kaoyan.backend.dto.AuthDtos.*;
import com.kaoyan.backend.entity.AppUser;
import com.kaoyan.backend.repository.UserRepository;
import com.kaoyan.backend.security.JwtService;
import lombok.RequiredArgsConstructor;

/**
 * 认证服务:注册 / 登录 / 取当前用户。
 * 密码用 BCrypt 哈希;登录成功签发 JWT。
 */
@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    /** 注册:校验重名 → 哈希密码 → 存库,返回新用户 id */
    public Long register(RegisterRequest req) {
        if (userRepo.existsByUsername(req.username())) {
            throw new BusinessException(40001, "用户名已被占用");
        }
        if (req.email() != null && !req.email().isBlank()
                && userRepo.existsByEmail(req.email())) {
            throw new BusinessException(40002, "邮箱已被注册");
        }
        AppUser u = new AppUser();
        u.setUsername(req.username());
        u.setEmail(req.email());
        u.setPasswordHash(passwordEncoder.encode(req.password()));
        u.setNickname(req.nickname() == null || req.nickname().isBlank()
                ? req.username() : req.nickname());
        u.setRole("USER");
        return userRepo.save(u).getId();
    }

    /** 登录:account 支持用户名或邮箱 → 验密码 → 签 token */
    public LoginResponse login(LoginRequest req) {
        AppUser u = userRepo.findByUsername(req.account())
                .or(() -> userRepo.findByEmail(req.account()))
                .orElseThrow(() -> new BusinessException(40101, "账号或密码错误"));

        if (!passwordEncoder.matches(req.password(), u.getPasswordHash())) {
            throw new BusinessException(40101, "账号或密码错误");
        }

        String token = jwtService.issue(u.getId(), u.getUsername(), u.getRole());
        return new LoginResponse(
                token,
                jwtService.getExpirationSeconds(),
                toUserInfo(u));
    }

    /** 取当前登录用户信息(由 JWT 解析出的 userId) */
    public UserInfo me(Long userId) {
        AppUser u = userRepo.findById(userId)
                .orElseThrow(() -> new BusinessException(40101, "用户不存在或登录已失效"));
        return toUserInfo(u);
    }

    private UserInfo toUserInfo(AppUser u) {
        return new UserInfo(u.getId(), u.getNickname(), u.getUsername(), u.getRole());
    }
}
