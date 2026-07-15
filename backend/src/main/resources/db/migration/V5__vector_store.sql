-- ============================================================
-- V5 · RAG 向量存储(Phase 3)
-- 一个 chunk = 一个(学校/专业/年份)结构化单元模板化成的中文句子。
-- embedding 由本地 Ollama qwen3_embedding 产出 → 2560 维。
-- 2560 维超过 pgvector 普通 vector 的 HNSW 2000 维上限,故用 halfvec
-- (半精度,pgvector 0.7+ 支持到 4000 维,精度损失极小、省一半空间)。
-- ============================================================
CREATE EXTENSION IF NOT EXISTS vector;

-- —— 向量 chunk 表 ——
CREATE TABLE document_chunk (
    id            BIGSERIAL PRIMARY KEY,
    source_table  VARCHAR(40) NOT NULL,   -- 来源表:admission_data/discipline_assessment/university
    source_id     BIGINT NOT NULL,        -- 来源行 id(溯源、可点回原始数据)
    university_id BIGINT REFERENCES university(id),
    major_id      BIGINT REFERENCES major(id),
    year          SMALLINT,               -- 元数据过滤维度(无年份的院校介绍留 NULL)
    content       TEXT NOT NULL,          -- 模板化后的 chunk 原文(embed 的输入)
    embedding     halfvec(2560),          -- 维度绑定 qwen3_embedding,换模型需重建
    content_hash  VARCHAR(64) NOT NULL,   -- 内容哈希:增量嵌入,内容没变则跳过
    created_at    TIMESTAMPTZ DEFAULT now(),
    UNIQUE (source_table, source_id)
);

-- 向量索引(HNSW,余弦距离;halfvec 才能在 2560 维建索引)
CREATE INDEX idx_chunk_embedding ON document_chunk
    USING hnsw (embedding halfvec_cosine_ops);

-- 中文关键词路:pg_trgm 字符级相似(替代需 zhparser 的 tsvector,免装扩展)
CREATE INDEX idx_chunk_content_trgm ON document_chunk
    USING gin (content gin_trgm_ops);

-- 元数据预过滤索引(先按校/年缩小候选,再向量检索)
CREATE INDEX idx_chunk_meta ON document_chunk(university_id, year);

COMMENT ON TABLE document_chunk IS 'RAG 向量 chunk:结构化单元模板化文本 + Ollama 2560维 embedding + trgm 全文,单表内做 hybrid 检索';
