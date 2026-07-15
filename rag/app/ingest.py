"""Ingest 管线:结构化表 → 模板化中文句子 → Ollama 向量化 → upsert document_chunk。

按 content_hash 增量:句子没变则跳过重嵌(省 Ollama 调用)。
一个 chunk = 一个可检索单元(某校某专业某年 / 某校某学科评估 / 某校简介)。
"""
import hashlib

from . import config, extract, ollama
from .db import get_conn

# 文档块 source_id 编码:file_id * STRIDE + chunk_index。
# STRIDE=100000 → 单文件最多 10 万块(远超实际),溯源可 divmod 反解出 file_id。
SOURCE_ID_STRIDE = 100000
DOC_SOURCE_TABLE = "document_file"

# 每类来源的取数 SQL。返回列约定:
# (source_id, university_id, major_id, year, content)
SQL_ADMISSION = """
SELECT ad.id, u.id, m.id, ad.year,
  u.name || ' ' || m.name || '(' || COALESCE(m.degree_type,'') || ')'
    || COALESCE(' ' || mo.college_name, '') || ' ' || ad.year || '年招生:'
    || COALESCE('计划招生' || ad.plan_count || '人,', '')
    || COALESCE('实际录取' || ad.enrolled_count || '人,', '')
    || COALESCE('报名' || ad.applied_count || '人,', '')
    || COALESCE('推免' || ad.recommended_cnt || '人,', '')
    || COALESCE('报录比' || ad.apply_admit_ratio || ',', '')
    || COALESCE('复试线' || ad.score_line_total || '分。', '')
FROM admission_data ad
JOIN major_offering mo ON mo.id = ad.offering_id
JOIN university u ON u.id = mo.university_id
JOIN major m ON m.id = mo.major_id
"""

SQL_ASSESSMENT = """
SELECT da.id, u.id, NULL::bigint, NULL::smallint,
  u.name || ' 的 ' || da.discipline_name || ' 学科在教育部'
    || COALESCE(da.round, '') || '学科评估中获得 ' || da.grade || ' 等级。'
FROM discipline_assessment da
JOIN university u ON u.id = da.university_id
WHERE da.grade IS NOT NULL
"""

SQL_UNIVERSITY = """
SELECT u.id, u.id, NULL::bigint, NULL::smallint,
  u.name || COALESCE('(' || u.short_name || ')', '') || ',位于'
    || COALESCE(u.province, '') || COALESCE(u.city, '') || ','
    || COALESCE(array_to_string(u.level_tags, '/') || '院校,', '')
    || COALESCE(u.type || '类。', '')
    || COALESCE(u.intro, '')
FROM university u
"""

SOURCES = [
    ("admission_data", SQL_ADMISSION),
    ("discipline_assessment", SQL_ASSESSMENT),
    ("university", SQL_UNIVERSITY),
]


def _hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def _collect_rows(conn) -> list[dict]:
    """跑三类模板 SQL,汇总所有待入库单元(未去空、未去重)。"""
    rows = []
    with conn.cursor() as cur:
        for source_table, sql in SOURCES:
            cur.execute(sql)
            for source_id, univ_id, major_id, year, content in cur.fetchall():
                if not content or not content.strip():
                    continue
                rows.append(dict(
                    source_table=source_table, source_id=source_id,
                    university_id=univ_id, major_id=major_id,
                    year=year, content=content.strip(),
                ))
    return rows


def _existing_hashes(conn) -> dict[tuple[str, int], str]:
    """已入库 chunk 的 (source_table, source_id) → content_hash,用于增量判断。"""
    with conn.cursor() as cur:
        cur.execute("SELECT source_table, source_id, content_hash FROM document_chunk")
        return {(t, sid): h for t, sid, h in cur.fetchall()}


def _upsert(conn, row: dict, vec: list[float], h: str) -> None:
    vec_literal = "[" + ",".join(f"{x:.6f}" for x in vec) + "]"
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO document_chunk
              (source_table, source_id, university_id, major_id, year,
               content, embedding, content_hash)
            VALUES (%s,%s,%s,%s,%s,%s,%s::halfvec,%s)
            ON CONFLICT (source_table, source_id) DO UPDATE SET
              university_id=EXCLUDED.university_id, major_id=EXCLUDED.major_id,
              year=EXCLUDED.year, content=EXCLUDED.content,
              embedding=EXCLUDED.embedding, content_hash=EXCLUDED.content_hash
            """,
            (row["source_table"], row["source_id"], row["university_id"],
             row["major_id"], row["year"], row["content"], vec_literal, h),
        )


def run(rebuild: bool = False, batch_size: int = 64) -> dict:
    """执行 ingest。rebuild=True 先清空全表重建。返回统计。"""
    inserted = updated = skipped = 0
    with get_conn() as conn:
        if rebuild:
            with conn.cursor() as cur:
                cur.execute("TRUNCATE document_chunk RESTART IDENTITY")
            existing = {}
        else:
            existing = _existing_hashes(conn)

        rows = _collect_rows(conn)
        # 先挑出需要重嵌的(新增 or 内容变化),批量向量化省 Ollama 往返
        todo = []
        for r in rows:
            h = _hash(r["content"])
            key = (r["source_table"], r["source_id"])
            if existing.get(key) == h:
                skipped += 1
            else:
                todo.append((r, h, key in existing))

        for i in range(0, len(todo), batch_size):
            batch = todo[i:i + batch_size]
            # ingest 无 LLM 竞争,长 keep_alive 让 embedding 常驻,避免每批重载
            vecs = ollama.embed([r["content"] for r, _, _ in batch],
                                keep_alive=config.INGEST_KEEP_ALIVE)
            for (r, h, was_present), vec in zip(batch, vecs):
                _upsert(conn, r, vec, h)
                if was_present:
                    updated += 1
                else:
                    inserted += 1

        with conn.cursor() as cur:
            cur.execute("SELECT count(*) FROM document_chunk")
            total = cur.fetchone()[0]

    return dict(inserted=inserted, updated=updated, skipped=skipped, total_chunks=total)


def ingest_file(file_id: int, path: str, file_type: str) -> dict:
    """解析单个已上传文档 → 切块 → 向量化 → upsert 到 document_chunk。

    每块 source_id = file_id * STRIDE + idx。整份文件先清掉旧块(支持重传覆盖),
    再写新块。回填 document_file.status / chunk_count / error。返回统计。
    """
    with get_conn() as conn:
        try:
            text = extract.extract_text(path, file_type)
            chunks = extract.chunk_text(text)
            if not chunks:
                _mark_file(conn, file_id, "failed", 0, "未从文档解析出可用文本")
                return dict(file_id=file_id, chunks=0, status="failed",
                            error="未从文档解析出可用文本")

            # 先删该文件旧块(重传时覆盖),再插新块
            base = file_id * SOURCE_ID_STRIDE
            with conn.cursor() as cur:
                cur.execute(
                    "DELETE FROM document_chunk WHERE source_table=%s "
                    "AND source_id >= %s AND source_id < %s",
                    (DOC_SOURCE_TABLE, base, base + SOURCE_ID_STRIDE))

            # 批量嵌入(ingest 无 LLM 竞争,长 keep_alive 常驻)
            for i in range(0, len(chunks), 64):
                batch = chunks[i:i + 64]
                vecs = ollama.embed(batch, keep_alive=config.INGEST_KEEP_ALIVE)
                for j, (content, vec) in enumerate(zip(batch, vecs)):
                    idx = i + j
                    row = dict(source_table=DOC_SOURCE_TABLE,
                               source_id=base + idx,
                               university_id=None, major_id=None, year=None,
                               content=content)
                    _upsert(conn, row, vec, _hash(content))

            _mark_file(conn, file_id, "done", len(chunks), None)
            return dict(file_id=file_id, chunks=len(chunks), status="done")
        except Exception as e:  # noqa: BLE001
            _mark_file(conn, file_id, "failed", 0, str(e)[:500])
            return dict(file_id=file_id, chunks=0, status="failed", error=str(e))


def _mark_file(conn, file_id: int, status: str, chunk_count: int, error) -> None:
    with conn.cursor() as cur:
        cur.execute(
            "UPDATE document_file SET status=%s, chunk_count=%s, error=%s WHERE id=%s",
            (status, chunk_count, error, file_id))
