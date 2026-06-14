"""多源录取数据加权仲裁。

数据正确性优先:分数线/录取数是"事实值",不做加权平均(会产出谁都没报过的数),
而是 winner-takes-all by weight —— 取权重最高源报的真实值。

逐字段独立仲裁:某源可能只有分数线没有报录比,各字段分别在"有该字段值的源"中决出。
"""
from collections import Counter

# 参与仲裁的字段(与 admission_candidate / admission_data 列对应)
FIELDS = [
    "plan_count", "enrolled_count", "applied_count",
    "recommended_cnt", "score_line_total", "apply_admit_ratio",
]


class Candidate:
    """单个源对某 (offering, year) 的一条候选。"""
    def __init__(self, source_id, weight, values: dict, crawled_at=None):
        self.source_id = source_id
        self.weight = float(weight) if weight is not None else 0.0
        self.values = values            # {field: value or None}
        self.crawled_at = crawled_at

    def get(self, field):
        return self.values.get(field)


def arbitrate_field(candidates, field):
    """对单字段在候选中决出胜者。

    规则(按优先级):
      1. 只在"该字段有非空值"的候选里比。
      2. 取权重最高者的值。
      3. 权重并列 → 多数表决(出现次数最多的值)。
      4. 仍并列 → 取最新 crawled_at;再并列取第一个。
    返回 (value, source_id, contested) —— contested=True 表示存在分歧需人工关注。
    """
    pool = [c for c in candidates if c.get(field) is not None]
    if not pool:
        return None, None, False

    distinct_vals = {c.get(field) for c in pool}
    contested = len(distinct_vals) > 1

    max_w = max(c.weight for c in pool)
    top = [c for c in pool if c.weight == max_w]

    if len(top) == 1:
        c = top[0]
        return c.get(field), c.source_id, contested

    # 权重并列:在最高权重组内多数表决
    vote = Counter(c.get(field) for c in top)
    best_val, best_n = vote.most_common(1)[0]
    tied_val = [v for v, n in vote.items() if n == best_n]
    if len(tied_val) == 1:
        src = next(c.source_id for c in top if c.get(field) == best_val)
        return best_val, src, contested

    # 仍并列:取最新 crawled_at
    newest = max(
        (c for c in top if c.get(field) in tied_val),
        key=lambda c: (c.crawled_at is not None, c.crawled_at),
    )
    return newest.get(field), newest.source_id, contested


def arbitrate(candidates):
    """对一个 (offering, year) 的全部候选做逐字段仲裁。

    返回 dict:
      values        各字段最终值
      field_sources 各字段胜出 source_id(溯源)
      contested     是否存在任一字段分歧(供标 verified=FALSE / 人工关注)
      winner_source 多数字段胜出的源(写正式表 admission_data.source_id)
    """
    values, field_sources = {}, {}
    any_contested = False
    src_counter = Counter()

    for f in FIELDS:
        val, src, contested = arbitrate_field(candidates, f)
        values[f] = val
        field_sources[f] = src
        any_contested = any_contested or contested
        if src is not None:
            src_counter[src] += 1

    winner_source = src_counter.most_common(1)[0][0] if src_counter else None
    return {
        "values": values,
        "field_sources": field_sources,
        "contested": any_contested,
        "winner_source": winner_source,
    }
