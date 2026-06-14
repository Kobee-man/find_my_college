-- ============================================================
-- V4 · 考研国家线(学科门类总分基准线)
-- 国家线维度 = (年份, 学科门类, 学位类型),与 offering/university 无关,
-- 故独立建表,不污染 admission 体系。复用 V3 的多源候选+仲裁模式。
-- ============================================================

-- —— 国家线正式表(仲裁结果) ——
CREATE TABLE national_score_line (
    id            BIGSERIAL PRIMARY KEY,
    year          SMALLINT NOT NULL,
    discipline    VARCHAR(40) NOT NULL,   -- 学科门类:哲学/工学/金融/电子信息…
    degree_type   VARCHAR(10) NOT NULL,   -- 学术学位 / 专业学位
    total_line    SMALLINT,               -- 总分线
    source_id     BIGINT REFERENCES data_source(id),  -- 胜出源
    verified      BOOLEAN DEFAULT FALSE,  -- 人工核验标记
    updated_at    TIMESTAMPTZ DEFAULT now(),
    UNIQUE (year, discipline, degree_type)
);
CREATE INDEX idx_nsl_year ON national_score_line(year);

-- —— 国家线候选表(多源原始值,仲裁前;永久保留供改权重重算) ——
CREATE TABLE national_line_candidate (
    id            BIGSERIAL PRIMARY KEY,
    year          SMALLINT NOT NULL,
    discipline    VARCHAR(40) NOT NULL,
    degree_type   VARCHAR(10) NOT NULL,
    total_line    SMALLINT,
    source_id     BIGINT NOT NULL REFERENCES data_source(id),
    raw_doc_id    BIGINT REFERENCES raw_document(id),
    source_weight NUMERIC(3,2),
    crawled_at    TIMESTAMPTZ DEFAULT now(),
    UNIQUE (year, discipline, degree_type, source_id)
);
CREATE INDEX idx_nlc_key ON national_line_candidate(year, discipline, degree_type);

COMMENT ON TABLE national_score_line IS '考研国家线,按学科门类的总分基准线,多源加权仲裁结果';
COMMENT ON TABLE national_line_candidate IS '国家线多源候选,仲裁前原始值';
