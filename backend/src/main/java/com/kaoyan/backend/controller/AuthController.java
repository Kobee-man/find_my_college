package com.kaoyan.backend.controller;

import java.util.Map;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.kaoyan.backend.common.ApiResponse;
import com.kaoyan.backend.common.BusinessException;
import com.kaoyan.backend.dto.AuthDtos.*;
import com.kaoyan.backend.service.AuthService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * 认证接口:注册 / 登录 / 当前用户。
 * 对齐 docs/09-api-contract.md 用户系统。
 * /register、/login 公开;/me 需携带 JWT。
 */
@Tag(name = "认证", description = "注册 / 登录 / 当前用户")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @Operation(summary = "注册")
    @PostMapping("/register")
    public ApiResponse<Map<String, Long>> register(@Valid @RequestBody RegisterRequest req) {
        Long userId = authService.register(req);
        return ApiResponse.ok(Map.of("userId", userId));
    }

    @Operation(summary = "登录,返回 JWT")
    @PostMapping("/login")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest req) {
        return ApiResponse.ok(authService.login(req));
    }

    @Operation(summary = "当前登录用户(需 Bearer token)")
    @GetMapping("/me")
    public ApiResponse<UserInfo> me(@AuthenticationPrincipal Long userId) {
        if (userId == null) {
            throw new BusinessException(40101, "未登录或登录已失效");
        }
        return ApiResponse.ok(authService.me(userId));
    }
}
