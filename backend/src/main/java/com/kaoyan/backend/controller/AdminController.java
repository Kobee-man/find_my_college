package com.kaoyan.backend.controller;

import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.kaoyan.backend.common.ApiResponse;
import com.kaoyan.backend.common.BusinessException;
import com.kaoyan.backend.dto.AdminDtos.AdmissionUpsertRequest;
import com.kaoyan.backend.dto.AdminDtos.AdmissionUpsertResponse;
import com.kaoyan.backend.service.AdminService;
import com.kaoyan.backend.service.RagDocumentService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * 管理员数据管理接口。全部需 ADMIN 角色:
 * - SecurityConfig 已配 /api/admin/** 需 hasRole("ADMIN")(URL 级)
 * - 此处再加方法级 @PreAuthorize 做纵深防御(依赖 @EnableMethodSecurity)
 * 对齐 docs/07-backend-api.md 的数据管理(ADMIN)分组。
 */
@Tag(name = "管理", description = "管理员数据录入(仅 ADMIN)")
@SecurityRequirement(name = "bearer-jwt")
@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;
    private final RagDocumentService ragDocumentService;

    @Operation(summary = "录入/更新录取数据(复试线/报录比/招生数),录入即 verified")
    @PostMapping("/admissions")
    public ApiResponse<AdmissionUpsertResponse> upsertAdmission(
            @Valid @RequestBody AdmissionUpsertRequest req,
            @AuthenticationPrincipal Long operatorId) {
        return ApiResponse.ok(adminService.upsertAdmission(req, operatorId));
    }

    @Operation(summary = "上传文档(PDF/Word/Excel)入 RAG 知识库,解析切块向量化")
    @PostMapping(value = "/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ApiResponse<String> uploadDocument(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "sourceNote", required = false) String sourceNote,
            @AuthenticationPrincipal Long operatorId) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(40000, "未选择文件或文件为空");
        }
        // 转发到 RAG,返回其 JSON 原文(含 filename/chunks/status)
        String ragResp = ragDocumentService.forward(file, sourceNote, operatorId);
        return ApiResponse.ok(ragResp);
    }
}
