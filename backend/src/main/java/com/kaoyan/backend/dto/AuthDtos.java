package com.kaoyan.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * 认证相关 DTO 集合,对齐 docs/09-api-contract.md 用户系统接口。
 * 用嵌套 record 归类,避免散落多个文件。
 */
public final class AuthDtos {

    private AuthDtos() {}

    /** 注册请求 */
    public record RegisterRequest(
            @NotBlank(message = "用户名不能为空") String username,
            String email,
            @NotBlank @Size(min = 8, message = "密码至少 8 位") String password,
            String nickname
    ) {}

    /** 登录请求:account 可为用户名或邮箱 */
    public record LoginRequest(
            @NotBlank(message = "账号不能为空") String account,
            @NotBlank(message = "密码不能为空") String password,
            boolean remember
    ) {}

    /** 用户信息(返回给前端,不含密码) */
    public record UserInfo(Long id, String nickname, String username, String role) {}

    /** 登录响应:token + 有效期 + 用户信息 */
    public record LoginResponse(String token, long expiresIn, UserInfo user) {}
}
