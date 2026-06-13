-- ============================================================
-- V2 · 种子数据(对齐前端 lib/data.ts 的 8 所院校示例)
-- 注:均为演示数据,真实数据由 Phase 3 爬虫采集入库。
-- ============================================================

-- —— 数据来源 ——
INSERT INTO data_source (id, name, url, source_type, reliability) VALUES
  (1, '研招网', 'https://yz.chsi.com.cn', 'crawl', 5),
  (2, '手动补充', NULL, 'manual', 3);
SELECT setval('data_source_id_seq', 2);

-- —— 院校(id, code, name, name_en, short, crest, province, city, region, tags, type, autonomous, enroll, intro) ——
INSERT INTO university
  (id, code, name, name_en, short_name, crest_color, province, city, region, level_tags, type, is_autonomous, enroll_total, intro) VALUES
  (1,'10001','北京大学','Peking University','北','#94070A','北京','北京','华北','{985,211,双一流}','综合',TRUE,4100,'文理基础学科与医学、经济、法学全面领先,人文社科报考热度常年居首。'),
  (2,'10003','清华大学','Tsinghua University','清','#660874','北京','北京','华北','{985,211,双一流}','综合',TRUE,3800,'工科见长的顶尖学府,计算机、电子、自动化等学科长期位列全国第一档。'),
  (3,'10335','浙江大学','Zhejiang University','浙','#003F88','浙江','杭州','华东','{985,211,双一流}','综合',TRUE,6200,'学科门类齐全,工科与农学、光学工程实力突出,招生规模位居全国前列。'),
  (4,'10246','复旦大学','Fudan University','复','#0F4C3A','上海','上海','华东','{985,211,双一流}','综合',TRUE,4300,'文理医并重,新闻、经济、临床医学优势显著。'),
  (5,'10248','上海交通大学','SJTU','交','#1B3A6B','上海','上海','华东','{985,211,双一流}','综合',TRUE,4600,'工科与医学双强,机械、船舶、电子信息口碑领先。'),
  (6,'10487','华中科技大学','HUST','华','#0E5E3E','湖北','武汉','华中','{985,211,双一流}','理工',FALSE,7200,'工科与医学实力雄厚,光电、机械、计算机招生规模大,性价比高。'),
  (7,'10286','东南大学','Southeast University','东','#7A1F2B','江苏','南京','华东','{985,211,双一流}','理工',FALSE,5400,'建筑、电子、信息与通信工程国内顶尖,地处华东录取机会较友好。'),
  (8,'10288','南京理工大学','NJUST','南','#5A3E8C','江苏','南京','华东','{211,双一流}','理工',FALSE,4800,'兵器科学与技术全国领先,计算机、自动化报录比友好,适合稳妥报考。');
SELECT setval('university_id_seq', 8);

-- —— 专业(计算机科学与技术 学硕 / 软件工程 专硕 / 金融 专硕 / 新闻与传播 专硕) ——
INSERT INTO major (id, discipline_code, name, degree_type, category) VALUES
  (1,'0812','计算机科学与技术','学硕','计算机类'),
  (2,'0835','软件工程','专硕','计算机类'),
  (3,'0251','金融','专硕','经济类'),
  (4,'0552','新闻与传播','专硕','文学类');
SELECT setval('major_id_seq', 4);

-- —— 招生专业 offering ——
-- 北大 4 个热门专业(对应详情页表格)
INSERT INTO major_offering (id, university_id, major_id, college_name, direction, study_mode) VALUES
  (1, 1, 1, '信息科学技术学院', '通用',   '全日制'),
  (2, 1, 2, '软件与微电子学院', '通用',   '全日制'),
  (3, 1, 3, '光华管理学院',     '通用',   '全日制'),
  (4, 1, 4, '新闻与传播学院',   '通用',   '全日制');
-- 其余院校各给一个「计算机学硕」offering,供列表页报录比/分数线展示
INSERT INTO major_offering (id, university_id, major_id, college_name, direction, study_mode) VALUES
  (5, 2, 1, '计算机系',         '通用', '全日制'),
  (6, 3, 1, '计算机科学与技术学院', '通用', '全日制'),
  (7, 4, 1, '计算机科学技术学院', '通用', '全日制'),
  (8, 5, 1, '电子信息与电气工程学院', '通用', '全日制'),
  (9, 6, 1, '计算机科学与技术学院', '通用', '全日制'),
  (10,7, 1, '计算机科学与工程学院', '通用', '全日制'),
  (11,8, 1, '计算机科学与工程学院', '通用', '全日制');
SELECT setval('major_offering_id_seq', 11);

-- —— 录取数据 ——
-- 北大计算机学硕(offering 1)近 6 年趋势(对应详情页折线图)
INSERT INTO admission_data (offering_id, year, plan_count, applied_count, enrolled_count, score_line_total, apply_admit_ratio, source_id, verified) VALUES
  (1, 2019, 38, 520, 38, 335, 13.7, 1, TRUE),
  (1, 2020, 40, 560, 40, 340, 14.0, 1, TRUE),
  (1, 2021, 40, 540, 40, 338, 13.5, 1, TRUE),
  (1, 2022, 42, 600, 42, 350, 14.3, 1, TRUE),
  (1, 2023, 42, 610, 42, 355, 14.5, 1, TRUE),
  (1, 2024, 42, 588, 42, 360, 14.0, 1, TRUE);
-- 北大其它 3 专业 2024 数据(详情页表格)
INSERT INTO admission_data (offering_id, year, plan_count, applied_count, enrolled_count, score_line_total, apply_admit_ratio, source_id, verified) VALUES
  (2, 2024, 120, 840, 120, 335,  7.0, 1, TRUE),
  (3, 2024, 30,  660, 30,  385, 22.0, 1, TRUE),
  (4, 2024, 25,  450, 25,  375, 18.0, 1, TRUE);
-- 其余院校计算机学硕 2024 数据(列表页/对比页用)
INSERT INTO admission_data (offering_id, year, plan_count, applied_count, enrolled_count, score_line_total, apply_admit_ratio, source_id, verified) VALUES
  (5,  2024, 60, 780, 60, 365, 13.0, 1, TRUE),
  (6,  2024, 90, 990, 90, 350, 11.0, 1, TRUE),
  (7,  2024, 70, 840, 70, 355, 12.0, 1, TRUE),
  (8,  2024, 65, 975, 65, 360, 15.0, 1, TRUE),
  (9,  2024, 95, 855, 95, 335,  9.0, 1, TRUE),
  (10, 2024, 60, 420, 60, 320,  7.0, 1, TRUE),
  (11, 2024, 80, 400, 80, 310,  5.0, 1, TRUE);

-- —— 考试科目(北大计算机学硕 2024) ——
INSERT INTO exam_requirements (offering_id, year, subject_code, subject_name, subject_type) VALUES
  (1, 2024, '101', '思想政治理论', '公共课'),
  (1, 2024, '201', '英语(一)',   '公共课'),
  (1, 2024, '301', '数学(一)',   '公共课'),
  (1, 2024, '408', '计算机学科专业基础综合', '专业课');

-- —— 学科评估(北大,对应详情页侧栏) ——
INSERT INTO discipline_assessment (university_id, discipline_name, round, grade) VALUES
  (1, '数学',             '第四轮', 'A+'),
  (1, '中国语言文学',     '第四轮', 'A+'),
  (1, '计算机科学与技术', '第四轮', 'A'),
  (1, '经济学',           '第四轮', 'A'),
  (1, '临床医学',         '第四轮', 'A-');
