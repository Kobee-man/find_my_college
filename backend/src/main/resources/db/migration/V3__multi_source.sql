-- ============================================================
-- V3 · 多源录取数据 + 置信度加权仲裁
-- 现有 admission_data 有 UNIQUE(offering_id, year),一个招生单元
-- 一年只存一行,存不下多源候选。新增候选表承接多源原始值,
-- 仲裁后才写正式表。data_source 增加小数权重列(0.0-1.0)。
-- ============================================================

-- —— data_source 增加置信度权重(小数,与旧 reliability 1-5 并存) ——
-- weight 由爬虫端 source_weights.py 配置写入,是多源仲裁的依据。
ALTER TABLE data_source ADD COLUMN IF NOT EXISTS weight NUMERIC(3,2);
-- source_type 取值语义扩展(无需改约束,仅约定):
--   official 官网 / agency 机构 / forum 论坛上岸帖 / manual 人工 / crawl 旧

COMMENT ON COLUMN data_source.weight IS '置信度权重 0.0-1.0,多源仲裁依据,官网高于机构高于论坛';

-- —— 录取数据候选表(offering × year × source 多行,保留每源原始值) ——
-- 永久保留各源候选,支持事后调整权重后重算仲裁。
CREATE TABLE admission_candidate (
    id                BIGSERIAL PRIMARY KEY,
    offering_id       BIGINT NOT NULL REFERENCES major_offering(id),
    year              SMALLINT NOT NULL,
    plan_count        INT,             -- 计划招生
    enrolled_count    INT,             -- 实际录取
    applied_count     INT,             -- 报名人数
    recommended_cnt   INT,             -- 推免
    score_line_total  SMALLINT,        -- 复试/录取总分线
    apply_admit_ratio NUMERIC(6,3),    -- 报录比
    source_id         BIGINT NOT NULL REFERENCES data_source(id),
    raw_doc_id        BIGINT REFERENCES raw_document(id),
    source_weight     NUMERIC(3,2),    -- 采集当时的权重快照(便于追溯)
    crawled_at        TIMESTAMPTZ DEFAULT now(),
    UNIQUE (offering_id, year, source_id)   -- 同一招生单元同年同源唯一
);
CREATE INDEX idx_cand_offering_year ON admission_candidate(offering_id, year);

COMMENT ON TABLE admission_candidate IS '多源录取数据候选,仲裁前的原始值,按权重决出正式表 admission_data';
