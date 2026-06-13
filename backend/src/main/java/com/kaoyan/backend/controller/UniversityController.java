package com.kaoyan.backend.controller;

import java.util.List;
import org.springframework.web.bind.annotation.*;
import com.kaoyan.backend.common.ApiResponse;
import com.kaoyan.backend.common.PageResult;
import com.kaoyan.backend.dto.AdmissionsDto;
import com.kaoyan.backend.dto.AssessmentDto;
import com.kaoyan.backend.dto.UniversityDto;
import com.kaoyan.backend.service.AdmissionService;
import com.kaoyan.backend.service.UniversityService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/**
 * 院校相关接口。
 * 路径与返回结构对齐 docs/09-api-contract.md。
 * 所有响应统一包 ApiResponse 信封。
 */
@Tag(name = "院校", description = "院校列表 / 详情 / 录取数据 / 学科评估")
@RestController
@RequestMapping("/api/universities")
@RequiredArgsConstructor
public class UniversityController {

    private final UniversityService universityService;
    private final AdmissionService admissionService;

    @Operation(summary = "院校列表 / 搜索")
    @GetMapping
    public ApiResponse<PageResult<UniversityDto>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String region,
            @RequestParam(required = false) String tag,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ApiResponse.ok(
                PageResult.of(universityService.search(q, region, tag, page, size)));
    }

    @Operation(summary = "院校详情")
    @GetMapping("/{id}")
    public ApiResponse<UniversityDto> detail(@PathVariable Long id) {
        return ApiResponse.ok(universityService.detail(id));
    }

    @Operation(summary = "录取数据(趋势 + 招生专业表)")
    @GetMapping("/{id}/admissions")
    public ApiResponse<AdmissionsDto> admissions(@PathVariable Long id) {
        return ApiResponse.ok(admissionService.byUniversity(id));
    }

    @Operation(summary = "学科评估")
    @GetMapping("/{id}/assessment")
    public ApiResponse<List<AssessmentDto>> assessment(@PathVariable Long id) {
        return ApiResponse.ok(universityService.assessment(id));
    }

    @Operation(summary = "相近院校")
    @GetMapping("/{id}/similar")
    public ApiResponse<List<UniversityDto>> similar(
            @PathVariable Long id,
            @RequestParam(defaultValue = "3") int limit) {
        return ApiResponse.ok(universityService.similar(id, limit));
    }
}
