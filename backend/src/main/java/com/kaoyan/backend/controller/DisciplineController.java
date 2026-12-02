package com.kaoyan.backend.controller;

import java.util.List;
import org.springframework.web.bind.annotation.*;
import com.kaoyan.backend.common.ApiResponse;
import com.kaoyan.backend.dto.DisciplineSchoolDto;
import com.kaoyan.backend.service.UniversityService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/**
 * 学科 / 专业相关接口:按专业反查学校。
 * 数据来自第四轮学科评估(discipline_assessment)。
 */
@Tag(name = "学科", description = "按专业搜学校 / 学科名列表")
@RestController
@RequestMapping("/api/disciplines")
@RequiredArgsConstructor
public class DisciplineController {

    private final UniversityService universityService;

    @Operation(summary = "按专业反查学校(按评估等级降序)")
    @GetMapping("/search")
    public ApiResponse<List<DisciplineSchoolDto>> search(
            @RequestParam String name,
            @RequestParam(required = false) String tag) {
        return ApiResponse.ok(universityService.searchByDiscipline(name, tag));
    }

    @Operation(summary = "学科名列表(供前端联想/下拉)")
    @GetMapping
    public ApiResponse<List<String>> list() {
        return ApiResponse.ok(universityService.disciplineNames());
    }
}
