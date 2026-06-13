package com.kaoyan.backend.common;

/**
 * 统一响应信封。
 * 对应 docs/09-api-contract.md 的 { code, message, data } 结构。
 * 成功时 code=0;前端据 code 判断成败,data 承载业务数据。
 *
 * @param code    业务码:0 成功,其余见 ErrorCode
 * @param message 提示信息(成功时可为 null)
 * @param data    业务数据
 */
public record ApiResponse<T>(int code, String message, T data) {

    /** 成功,带数据 */
    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(0, null, data);
    }

    /** 失败,带业务码与提示 */
    public static <T> ApiResponse<T> error(int code, String message) {
        return new ApiResponse<>(code, message, null);
    }
}
