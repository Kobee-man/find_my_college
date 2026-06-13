# 3. 数据库设计 (PostgreSQL)

## 设计原则

- **年份作为独立维度**,不冗余进主表
- **专业目录可变更**:用 `major_offering` 解耦,历史数据不丢
- **所有数值可溯源**:带 `source_id`、`raw_doc_id`、采集时间、人工核验标记

## 扩展启用

```sql
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;   -- 模糊匹配学校名
```

## 学校 / 专业

```sql
-- 学校表
CREATE TABLE university (
    id              BIGSERIAL PRIMARY KEY,
    code            VARCHAR(20) UNIQUE,          -- 院校代码(研招网)
    name            VARCHAR(100) NOT NULL,
    name_aliases    TEXT[],                      -- 别名:北大/北京大学
    province        VARCHAR(20) NOT NULL,
    city            VARCHAR(40),
    level_tags      VARCHAR(20)[],               -- {985,211,双一流}
    type            VARCHAR(30),                 -- 综合/理工/师范...
    is_autonomous   BOOLEAN DEFAULT FALSE,       -- 是否34所自划线
    website         VARCHAR(255),
    intro           TEXT,
    created_at      TIMESTAMPTZ DEFAULT now(),
    updated_at      TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX idx_univ_name_trgm ON university USING gin (name gin_trgm_ops);
CREATE INDEX idx_univ_province ON university(province);

-- 专业表(学科目录,与具体学校解耦)
CREATE TABLE major (
    id              BIGSERIAL PRIMARY KEY,
    discipline_code VARCHAR(20),                 -- 学科门类代码 0812等
    name            VARCHAR(120) NOT NULL,       -- 计算机科学与技术
    degree_type     VARCHAR(10),                 -- 学硕/专硕
    category        VARCHAR(60),                 -- 一级学科
    UNIQUE(discipline_code, name, degree_type)
);

-- 招生专业(某校-某专业-某院系 的招生单元,跨年份稳定标识)
CREATE TABLE major_offering (
    id              BIGSERIAL PRIMARY KEY,
    university_id   BIGINT NOT NULL REFERENCES university(id),
    major_id        BIGINT NOT NULL REFERENCES major(id),
    college_name    VARCHAR(120),                -- 开设院系
    direction       VARCHAR(200),                -- 研究方向
    study_mode      VARCHAR(20),                 -- 全日制/非全日制
    UNIQUE(university_id, major_id, college_name, direction)
);
```

## 年度数据(核心维度表)

```sql
-- 录取/招生数据(一行 = 一个招生单元的某一年)
CREATE TABLE admission_data (
    id               BIGSERIAL PRIMARY KEY,
    offering_id      BIGINT NOT NULL REFERENCES major_offering(id),
    year             SMALLINT NOT NULL,
    plan_count       INT,            -- 计划招生人数
    enrolled_count   INT,            -- 实际录取人数
    applied_count    INT,            -- 报名人数(算报录比)
    recommended_cnt  INT,            -- 推免人数
    score_line_total SMALLINT,       -- 复试/录取总分线
    score_politics   SMALLINT,
    score_english    SMALLINT,
    score_major_one  SMALLINT,
    score_major_two  SMALLINT,
    min_admit_score  SMALLINT,       -- 最低录取分
    avg_admit_score  NUMERIC(5,1),   -- 平均录取分
    apply_admit_ratio NUMERIC(6,3),  -- 报录比(派生,可入库加速)
    source_id        BIGINT REFERENCES data_source(id),
    raw_doc_id       BIGINT REFERENCES raw_document(id),
    crawled_at       TIMESTAMPTZ,
    verified         BOOLEAN DEFAULT FALSE,       -- 人工核验标记
    UNIQUE(offering_id, year)
);
CREATE INDEX idx_adm_offering_year ON admission_data(offering_id, year DESC);

-- 考试科目
CREATE TABLE exam_requirements (
    id              BIGSERIAL PRIMARY KEY,
    offering_id     BIGINT NOT NULL REFERENCES major_offering(id),
    year            SMALLINT NOT NULL,
    subject_code    VARCHAR(10),    -- 101思政,201英语,408...
    subject_name    VARCHAR(120),
    subject_type    VARCHAR(20),    -- 公共课/专业课
    reference_books TEXT,           -- 参考书目
    UNIQUE(offering_id, year, subject_code)
);

-- 学科评估(教育部第N轮)
CREATE TABLE discipline_assessment (
    id              BIGSERIAL PRIMARY KEY,
    university_id   BIGINT NOT NULL REFERENCES university(id),
    discipline_code VARCHAR(20) NOT NULL,
    discipline_name VARCHAR(120),
    round           VARCHAR(20),    -- 第四轮/第五轮
    grade           VARCHAR(5),     -- A+,A,A-,B+...
    UNIQUE(university_id, discipline_code, round)
);
```

## 溯源 / 原始数据

```sql
-- 数据来源
CREATE TABLE data_source (
    id          BIGSERIAL PRIMARY KEY,
    name        VARCHAR(80),        -- 研招网/XX大学研究生院
    url         VARCHAR(500),
    source_type VARCHAR(20),        -- crawl/manual
    reliability SMALLINT DEFAULT 3  -- 1-5可信度
);

-- 原始文档(爬虫落地,保留以便重新清洗)
CREATE TABLE raw_document (
    id           BIGSERIAL PRIMARY KEY,
    source_id    BIGINT REFERENCES data_source(id),
    url          VARCHAR(800),
    content_type VARCHAR(20),       -- html/pdf/json
    raw_content  TEXT,
    content_hash VARCHAR(64),       -- 去重/增量判断
    crawled_at   TIMESTAMPTZ DEFAULT now(),
    UNIQUE(content_hash)
);
```

## 用户 / 问答

```sql
-- 用户
CREATE TABLE app_user (
    id            BIGSERIAL PRIMARY KEY,
    username      VARCHAR(50) UNIQUE NOT NULL,
    email         VARCHAR(120) UNIQUE,
    password_hash VARCHAR(100) NOT NULL,   -- BCrypt
    role          VARCHAR(20) DEFAULT 'USER', -- USER/ADMIN
    created_at    TIMESTAMPTZ DEFAULT now()
);

-- 用户背景画像(推荐用)
CREATE TABLE user_profile (
    user_id             BIGINT PRIMARY KEY REFERENCES app_user(id),
    undergrad_level     VARCHAR(20),   -- 985/211/双非
    undergrad_major     VARCHAR(120),
    target_major_id     BIGINT REFERENCES major(id),
    mock_score          SMALLINT,      -- 估分
    preferred_provinces VARCHAR(20)[],
    risk_preference     VARCHAR(10)    -- 冲/稳/保
);

-- 问答记录
CREATE TABLE user_query_log (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT REFERENCES app_user(id),
    session_id       UUID,
    question         TEXT NOT NULL,
    answer           TEXT,
    retrieved_chunks BIGINT[],      -- 引用的chunk id
    latency_ms       INT,
    token_usage      INT,
    created_at       TIMESTAMPTZ DEFAULT now()
);
```

## 向量存储(pgvector)

```sql
-- 向量 chunk 表
CREATE TABLE document_chunk (
    id            BIGSERIAL PRIMARY KEY,
    source_table  VARCHAR(40),        -- 来源:admission_data/university...
    source_id     BIGINT,             -- 来源行id(溯源)
    university_id BIGINT REFERENCES university(id),
    major_id      BIGINT REFERENCES major(id),
    year          SMALLINT,           -- 元数据过滤维度
    content       TEXT NOT NULL,      -- chunk原文
    embedding     vector(1024),       -- 维度随模型(bge-large-zh=1024)
    tsv           tsvector,           -- 全文检索(BM25近似)
    created_at    TIMESTAMPTZ DEFAULT now()
);
-- 向量索引(HNSW,生产推荐)
CREATE INDEX idx_chunk_embedding ON document_chunk
    USING hnsw (embedding vector_cosine_ops);
-- 全文索引
CREATE INDEX idx_chunk_tsv ON document_chunk USING gin(tsv);
-- 元数据过滤索引
CREATE INDEX idx_chunk_meta ON document_chunk(university_id, year);
```

## 设计要点

- `major_offering` 把"招生单元"和"年度数据"解耦 → 专业/院系调整时历史数据不丢。
- `admission_data.year` 是查询主维度,所有趋势查询走 `(offering_id, year)`。
- 所有数值表挂 `source_id`/`raw_doc_id` → 可溯源、可重清洗、可标记可信度。
- `document_chunk` 同时存 `embedding` 和 `tsv`,在一张表内做 hybrid,省独立向量库。
- 换 embedding 模型需改 `vector()` 维度并重建 HNSW 索引,故模型选型要先定。
