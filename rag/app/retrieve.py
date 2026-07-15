"""Hybrid 检索:向量路 ∥ 关键词路(pg_trgm) → RRF 融合。

中文全文用 pg_trgm 的 word_similarity 替代 tsvector(免装 zhparser)。
两路各取 CANDIDATE_K 候选,倒数排名融合(RRF)后取 TOP_K。
"""
from . import config, ollama
from .db import get_conn

# 向量路:halfvec 余弦距离升序(<=> 是距离,越小越近)
SQL_VECTOR = """
SELECT id, source_table, source_id, content,
       1 - (embedding <=> %s::halfvec) AS cosine
FROM document_chunk
WHERE embedding IS NOT NULL
ORDER BY embedding <=> %s::halfvec
LIMIT %s
"""

# 关键词路:trgm 词相似度降序
SQL_TRGM = """
SELECT id, source_table, source_id, content,
       word_similarity(%s, content) AS sim
FROM document_chunk
WHERE %s <%% content
ORDER BY sim DESC
LIMIT %s
"""


def _rrf(vec_rows: list, trgm_rows: list) -> dict[int, float]:
    """倒数排名融合。score = Σ 1/(k + rank)。"""
    scores: dict[int, float] = {}
    for rank, r in enumerate(vec_rows):
        scores[r[0]] = scores.get(r[0], 0.0) + 1.0 / (config.RRF_K + rank + 1)
    for rank, r in enumerate(trgm_rows):
        scores[r[0]] = scores.get(r[0], 0.0) + 1.0 / (config.RRF_K + rank + 1)
    return scores


def search(question: str, top_k: int | None = None) -> tuple[list[dict], float]:
    """返回 (融合后的 top_k chunk, 向量最高余弦相似)。

    第二个返回值供反幻觉阈值判断:太低 → 判"暂无数据"不调 LLM。
    """
    top_k = top_k or config.TOP_K
    # keep_alive=0:查询向量算完立即卸载 embedding,给随后的 LLM 腾显存
    qvec = ollama.embed_one(question, keep_alive=config.QUERY_KEEP_ALIVE)
    vec_literal = "[" + ",".join(f"{x:.6f}" for x in qvec) + "]"

    with get_conn() as conn, conn.cursor() as cur:
        cur.execute(SQL_VECTOR, (vec_literal, vec_literal, config.CANDIDATE_K))
        vec_rows = cur.fetchall()
        cur.execute(SQL_TRGM, (question, question, config.CANDIDATE_K))
        trgm_rows = cur.fetchall()

    best_cosine = max((r[4] for r in vec_rows), default=0.0)
    meta = {r[0]: r for r in vec_rows + trgm_rows}   # id → 行(含 content)
    fused = _rrf(vec_rows, trgm_rows)
    ranked = sorted(fused.items(), key=lambda kv: kv[1], reverse=True)[:top_k]

    hits = []
    for cid, score in ranked:
        _, source_table, source_id, content, _ = meta[cid]
        hits.append(dict(chunk_id=cid, source_table=source_table,
                         source_id=source_id, content=content,
                         score=round(score, 6)))
    return hits, float(best_cosine)
