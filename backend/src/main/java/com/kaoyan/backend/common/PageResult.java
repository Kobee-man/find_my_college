package com.kaoyan.backend.common;

import java.util.List;
import org.springframework.data.domain.Page;

/**
 * 分页结果信封,对应契约的
 * { items, total, page, size } 结构。
 *
 * @param items 当前页数据
 * @param total 总记录数
 * @param page  当前页码(从 1 起)
 * @param size  每页大小
 */
public record PageResult<T>(List<T> items, long total, int page, int size) {

    /**
     * 由 Spring Data 的 Page 构造。注意 Spring 的 page 从 0 起,
     * 对外 +1 转成从 1 起,与前端契约一致。
     */
    public static <T> PageResult<T> of(Page<T> page) {
        return new PageResult<>(
                page.getContent(),
                page.getTotalElements(),
                page.getNumber() + 1,
                page.getSize());
    }
}
