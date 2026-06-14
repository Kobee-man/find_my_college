package com.kaoyan.backend.controller;

import java.util.List;
import org.springframework.web.bind.annotation.*;
import com.kaoyan.backend.common.ApiResponse;
import com.kaoyan.backend.dto.NationalLineDto;
import com.kaoyan.backend.entity.NationalScoreLine;
import com.kaoyan.backend.repository.NationalScoreLineRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/**
 * 国家线接口:按学科门类查考研国家线(复试基准线)。
 * 用于院校某专业无真实校线时的"国家线参考"兜底展示。
 */
@Tag(name = "国家线", description = "按学科门类查考研国家线")
@RestController
@RequestMapping("/api/national-lines")
@RequiredArgsConstructor
public class NationalLineController {

    private final NationalScoreLineRepository repo;

    @Operation(summary = "按学科门类查国家线(可选年份)")
    @GetMapping
    public ApiResponse<List<NationalLineDto>> list(
            @RequestParam String discipline,
            @RequestParam(required = false) Short year) {
        List<NationalLineDto> data = repo.findByDiscipline(discipline, year).stream()
                .map(n -> new NationalLineDto(
                        n.getYear(), n.getDiscipline(), n.getDegreeType(), n.getTotalLine()))
                .toList();
        return ApiResponse.ok(data);
    }
}
