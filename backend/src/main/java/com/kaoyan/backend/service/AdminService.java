package com.kaoyan.backend.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.kaoyan.backend.common.BusinessException;
import com.kaoyan.backend.dto.AdminDtos.AdmissionUpsertRequest;
import com.kaoyan.backend.dto.AdminDtos.AdmissionUpsertResponse;
import com.kaoyan.backend.entity.AdmissionData;
import com.kaoyan.backend.entity.Major;
import com.kaoyan.backend.entity.MajorOffering;
import com.kaoyan.backend.entity.University;
import com.kaoyan.backend.repository.AdmissionDataRepository;
import com.kaoyan.backend.repository.MajorOfferingRepository;
import com.kaoyan.backend.repository.MajorRepository;
import com.kaoyan.backend.repository.UniversityRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * 管理员数据管理服务。仅经 ADMIN 鉴权的接口调用(见 AdminController)。
 *
 * <p>录取数据录入:管理员是终审者,录入即 verified=TRUE 直接展示 —— 与离线
 * CSV 脚本(verified=FALSE 待终审)不同。数值规则一致:分数 0-500、人数非负
 * (交由 DTO 校验),留空为 NULL 不写 0;报录比留空则由 applied/enrolled 派生。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class AdminService {

    private final UniversityRepository universityRepo;
    private final MajorRepository majorRepo;
    private final MajorOfferingRepository offeringRepo;
    private final AdmissionDataRepository admissionRepo;

    /**
     * 录入/更新一条录取数据。按 (univCode+major+degree+college) 定位 offering,
     * 同一 (offering, year) 已存在则更新,否则新建。整体一个事务。
     */
    @Transactional
    public AdmissionUpsertResponse upsertAdmission(AdmissionUpsertRequest req, Long operatorId) {
        // 1. 院校必须已在库(录入不创建院校,避免脏代码)
        University univ = universityRepo.findByCode(req.univCode().trim())
                .orElseThrow(() -> new BusinessException(40401,
                        "院校代码不存在: " + req.univCode() + "(请先确认院校已入库)"));

        // 2. 专业:找/建(按 名称+学位类型)
        String majorName = req.majorName().trim();
        String degree = req.degreeType().trim();
        Major major = majorRepo.findByNameAndDegreeType(majorName, degree)
                .orElseGet(() -> {
                    Major m = new Major();
                    m.setName(majorName);
                    m.setDegreeType(degree);
                    return majorRepo.save(m);
                });

        // 3. offering:找/建(校+专业+院系)
        String college = req.college().trim();
        MajorOffering offering = offeringRepo
                .findByUniversityMajorCollege(univ.getId(), major.getId(), college)
                .orElseGet(() -> {
                    MajorOffering o = new MajorOffering();
                    o.setUniversity(univ);
                    o.setMajor(major);
                    o.setCollegeName(college);
                    return offeringRepo.save(o);
                });

        // 4. admission_data:同 (offering, year) upsert
        AdmissionData row = admissionRepo
                .findByOfferingIdAndYear(offering.getId(), req.year())
                .orElseGet(AdmissionData::new);
        boolean isNew = row.getId() == null;

        row.setOffering(offering);
        row.setYear(req.year());
        row.setScoreLineTotal(req.scoreLineTotal());
        row.setPlanCount(req.planCount());
        row.setAppliedCount(req.appliedCount());
        row.setEnrolledCount(req.enrolledCount());
        row.setRecommendedCnt(req.recommendedCnt());
        row.setApplyAdmitRatio(deriveRatio(req));
        // 管理员即终审者,直接可信
        row.setVerified(true);

        AdmissionData saved = admissionRepo.save(row);
        log.info("管理员 {} {} 录取数据 offering={} year={} (admissionId={})",
                operatorId, isNew ? "新增" : "更新", offering.getId(), req.year(), saved.getId());

        return new AdmissionUpsertResponse(
                saved.getId(), offering.getId(), univ.getId(), major.getId(),
                isNew ? "created" : "updated", saved.getApplyAdmitRatio(), true);
    }

    /**
     * 报录比:填了用填写值;否则若 applied 与 enrolled>0 则派生 applied/enrolled(2 位)。
     * 与 scripts/import_admissions.parse_ratio 一致。
     */
    private BigDecimal deriveRatio(AdmissionUpsertRequest req) {
        if (req.applyAdmitRatio() != null) {
            return req.applyAdmitRatio();
        }
        Integer applied = req.appliedCount();
        Integer enrolled = req.enrolledCount();
        if (applied != null && enrolled != null && enrolled > 0) {
            return BigDecimal.valueOf(applied)
                    .divide(BigDecimal.valueOf(enrolled), 2, RoundingMode.HALF_UP);
        }
        return null;
    }
}
