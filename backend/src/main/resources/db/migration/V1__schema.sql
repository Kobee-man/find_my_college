-- ============================================================
-- V1 · 结构化表(Phase 2)
-- 基于 docs/03-database.md。向量表(document_chunk)留到 Phase 3。
-- 扩展 vector / pg_trgm 已在建库时启用,此处幂等确认。
-- ============================================================
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- —— 数据来源(溯源) ——
CREATE TABLE data_source (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(80),
    url         VARCHAR(500),
    source_type VARCHAR(20),          -- crawl / manual
    reliability SMALLINT DEFAULT 3    -- 1-5 可信度
);

-- —— 原始文档(爬虫落地,保留以便重新清洗) ——
CREATE TABLE raw_document (
    id           BIGSERIAL PRIMARY KEY,
    source_id    BIGINT REFERENCES data_source(id),
    url          VARCHAR(800),
    content_type VARCHAR(20),         -- html / pdf / json
    raw_content  TEXT,
    content_hash VARCHAR(64) UNIQUE,  -- 去重 / 增量判断
    crawled_at   TIMESTAMPTZ DEFAULT now()
);

-- —— 学校 ——
CREATE TABLE university (
    id            BIGSERIAL PRIMARY KEY,
    code          VARCHAR(20) UNIQUE,          -- 院校代码
    name          VARCHAR(100) NOT NULL,
    name_en       VARCHAR(120),
    short_name    VARCHAR(10),                 -- 简称单字,前端校徽用
    crest_color   VARCHAR(10),                 -- 校徽品牌色 #RRGGBB
    province      VARCHAR(20) NOT NULL,
    city          VARCHAR(40),
    region        VARCHAR(20),                 -- 华北 / 华东 …(地区筛选)
    level_tags    VARCHAR(20)[],               -- {985,211,双一流}
    type          VARCHAR(30),                 -- 综合 / 理工 / 师范
    is_autonomous BOOLEAN DEFAULT FALSE,        -- 是否 34 所自划线
    enroll_total  INT,                          -- 年招生规模
    intro         TEXT,
    created_at    TIMESTAMPTZ DEFAULT now(),
    updated_at    TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_univ_name_trgm ON university USING gin (name gin_trgm_ops);
CREATE INDEX idx_univ_region    ON university(region);

-- —— 专业(学科目录,与具体学校解耦) ——
CREATE TABLE major (
    id              BIGSERIAL PRIMARY KEY,
    discipline_code VARCHAR(20),
    name            VARCHAR(120) NOT NULL,
    degree_type     VARCHAR(10),                -- 学硕 / 专硕
    category        VARCHAR(60),
    UNIQUE (discipline_code, name, degree_type)
);

-- —— 招生专业(某校-某专业-某院系,跨年份稳定标识) ——
CREATE TABLE major_offering (
    id            BIGSERIAL PRIMARY KEY,
    university_id BIGINT NOT NULL REFERENCES university(id),
    major_id      BIGINT NOT NULL REFERENCES major(id),
    college_name  VARCHAR(120),                 -- 开设院系
    direction     VARCHAR(200),                 -- 研究方向
    study_mode    VARCHAR(20),                  -- 全日制 / 非全日制
    UNIQUE (university_id, major_id, college_name, direction)
);
CREATE INDEX idx_offering_univ ON major_offering(university_id);

-- —— 录取/招生数据(年份维度核心表,一行 = 招生单元的某一年) ——
CREATE TABLE admission_data (
    id                BIGSERIAL PRIMARY KEY,
    offering_id       BIGINT NOT NULL REFERENCES major_offering(id),
    year              SMALLINT NOT NULL,
    plan_count        INT,             -- 计划招生人数
    enrolled_count    INT,             -- 实际录取人数
    applied_count     INT,             -- 报名人数
    recommended_cnt   INT,             -- 推免人数
    score_line_total  SMALLINT,        -- 复试/录取总分线
    apply_admit_ratio NUMERIC(6,3),    -- 报录比(派生,加速查询)
    source_id         BIGINT REFERENCES data_source(id),
    raw_doc_id        BIGINT REFERENCES raw_document(id),
    crawled_at        TIMESTAMPTZ,
    verified          BOOLEAN DEFAULT FALSE,   -- 人工核验标记
    UNIQUE (offering_id, year)
);
CREATE INDEX idx_adm_offering_year ON admission_data(offering_id, year DESC);

-- —— 考试科目 ——
CREATE TABLE exam_requirements (
    id              BIGSERIAL PRIMARY KEY,
    offering_id     BIGINT NOT NULL REFERENCES major_offering(id),
    year            SMALLINT NOT NULL,
    subject_code    VARCHAR(10),       -- 101 思政,201 英语,408…
    subject_name    VARCHAR(120),
    subject_type    VARCHAR(20),       -- 公共课 / 专业课
    UNIQUE (offering_id, year, subject_code)
);

-- —— 学科评估(教育部第 N 轮) ——
CREATE TABLE discipline_assessment (
    id              BIGSERIAL PRIMARY KEY,
    university_id   BIGINT NOT NULL REFERENCES university(id),
    discipline_code VARCHAR(20),
    discipline_name VARCHAR(120),
    round           VARCHAR(20),       -- 第四轮 / 第五轮
    grade           VARCHAR(5),        -- A+,A,A-,B+…
    UNIQUE (university_id, discipline_name, round)
);
CREATE INDEX idx_assess_univ ON discipline_assessment(university_id);

-- —— 用户 ——
CREATE TABLE app_user (
    id            BIGSERIAL PRIMARY KEY,
    username      VARCHAR(50) UNIQUE NOT NULL,
    email         VARCHAR(120) UNIQUE,
    password_hash VARCHAR(100) NOT NULL,    -- BCrypt
    nickname      VARCHAR(50),
    role          VARCHAR(20) DEFAULT 'USER',  -- USER / ADMIN
    exam_year     SMALLINT,
    created_at    TIMESTAMPTZ DEFAULT now()
);

-- —— 用户择校画像(推荐用) ——
CREATE TABLE user_profile (
    user_id             BIGINT PRIMARY KEY REFERENCES app_user(id),
    undergrad_level     VARCHAR(20),
    undergrad_major     VARCHAR(120),
    target_major        VARCHAR(120),
    mock_score          SMALLINT,
    preferred_regions   VARCHAR(20)[],
    risk_preference     VARCHAR(10)         -- 冲 / 稳 / 保
);

-- —— 用户收藏院校 ——
CREATE TABLE user_favorite (
    user_id       BIGINT NOT NULL REFERENCES app_user(id),
    university_id BIGINT NOT NULL REFERENCES university(id),
    created_at    TIMESTAMPTZ DEFAULT now(),
    PRIMARY KEY (user_id, university_id)
);

-- —— 问答记录 ——
CREATE TABLE user_query_log (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT REFERENCES app_user(id),
    session_id  UUID,
    question    TEXT NOT NULL,
    answer      TEXT,
    latency_ms  INT,
    created_at  TIMESTAMPTZ DEFAULT now()
);
