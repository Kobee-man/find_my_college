package com.kaoyan.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import com.kaoyan.backend.security.JwtAuthFilter;
import lombok.RequiredArgsConstructor;

/**
 * Spring Security 配置(JWT 无状态鉴权)。
 * - 关闭 CSRF / Session(用 token,不用 cookie session)
 * - 公开:院校查询、注册登录、Swagger
 * - 需登录:/api/users/**(个人画像/收藏)
 * - 需 ADMIN:/api/admin/**
 * - JwtAuthFilter 在用户名密码过滤器前执行,负责解析 token
 */
@Configuration
@EnableMethodSecurity   // 开启方法级 @PreAuthorize(管理员接口纵深防御)
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                // JWT 无状态,关闭 CSRF
                .csrf(AbstractHttpConfigurer::disable)
                // CORS 交给 WebConfig 的全局配置(默认开启)
                .cors(cors -> {})
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // 公开:认证接口
                        .requestMatchers("/api/auth/**").permitAll()
                        // 公开:院校相关查询(GET)
                        .requestMatchers(HttpMethod.GET, "/api/universities/**", "/api/compare/**").permitAll()
                        // 公开:学科 / 按专业搜学校(GET)
                        .requestMatchers(HttpMethod.GET, "/api/disciplines/**", "/api/disciplines").permitAll()
                        // 公开:国家线(GET)
                        .requestMatchers(HttpMethod.GET, "/api/national-lines", "/api/national-lines/**").permitAll()
                        // 公开:RAG 流式问答(联调阶段先公开,后续加登录/限流)
                        .requestMatchers(HttpMethod.POST, "/api/chat").permitAll()
                        // 公开:Swagger 文档
                        .requestMatchers("/swagger-ui/**", "/v3/api-docs/**", "/swagger-ui.html").permitAll()
                        // 管理接口需 ADMIN
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        // 其余(如 /api/users/**)需登录
                        .anyRequest().authenticated())
                // 装入 JWT 过滤器
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    /** 密码编码器:BCrypt */
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
