package com.kaoyan.backend.common;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import lombok.extern.slf4j.Slf4j;

/**
 * 全局异常处理:把异常统一转成 ApiResponse 信封,
 * 保证前端拿到的永远是 { code, message, data } 结构。
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    /** 业务异常:用其自带 code,HTTP 状态按 code 段位映射 */
    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiResponse<Void>> handleBusiness(BusinessException ex) {
        log.warn("业务异常 code={} msg={}", ex.getCode(), ex.getMessage());
        int seg = ex.getCode() / 100;
        HttpStatus status = switch (seg) {
            case 404 -> HttpStatus.NOT_FOUND;     // 404xx
            case 401 -> HttpStatus.UNAUTHORIZED;  // 401xx 未认证
            case 403 -> HttpStatus.FORBIDDEN;     // 403xx 无权限
            default -> HttpStatus.BAD_REQUEST;    // 400xx 等
        };
        return ResponseEntity.status(status)
                .body(ApiResponse.error(ex.getCode(), ex.getMessage()));
    }

    /** 参数校验失败(@Valid):取第一条提示,返回 40000 */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidation(MethodArgumentNotValidException ex) {
        String msg = ex.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(e -> e.getDefaultMessage())
                .orElse("参数校验失败");
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(40000, msg));
    }

    /** 兜底:未预期的异常,记录堆栈并返回 50000 */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleUnexpected(Exception ex) {
        log.error("未预期异常", ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.error(50000, "服务器内部错误"));
    }
}
