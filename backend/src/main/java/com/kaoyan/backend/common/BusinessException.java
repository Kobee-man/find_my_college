package com.kaoyan.backend.common;

/**
 * 业务异常。Service 层抛出,由 GlobalExceptionHandler 统一转成 ApiResponse。
 * 携带契约约定的业务码(见 docs/09-api-contract.md 错误码段位)。
 */
public class BusinessException extends RuntimeException {

    private final int code;

    public BusinessException(int code, String message) {
        super(message);
        this.code = code;
    }

    public int getCode() {
        return code;
    }

    /** 资源不存在,40401 */
    public static BusinessException notFound(String message) {
        return new BusinessException(40401, message);
    }
}
