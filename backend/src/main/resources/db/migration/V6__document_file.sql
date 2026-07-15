-- ============================================================
-- V6 · 文档知识库来源表(Phase 3)
-- 管理员上传的 PDF/Word/Excel 文件元数据。文件正文由 RAG 服务解析、
-- 切块后写入 document_chunk(source_table='document_file'),
-- source_id 编码为 file_id * 100000 + chunk_index,溯源可反解出文件。
-- ============================================================
CREATE TABLE document_file (
    id           BIGSERIAL PRIMARY KEY,
    filename     VARCHAR(255) NOT NULL,   -- 原始文件名
    file_type    VARCHAR(16)  NOT NULL,   -- pdf / docx / xlsx
    source_note  TEXT,                    -- 来源说明(溯源凭证)
    uploaded_by  BIGINT REFERENCES app_user(id),  -- 上传的管理员
    status       VARCHAR(16) NOT NULL DEFAULT 'pending',  -- pending/done/failed
    chunk_count  INTEGER DEFAULT 0,       -- 切块数(解析后回填)
    error        TEXT,                    -- 解析失败时的原因
    created_at   TIMESTAMPTZ DEFAULT now()
);

COMMENT ON TABLE document_file IS 'RAG 文档知识库:管理员上传的 PDF/Word/Excel 元数据,正文切块入 document_chunk';
