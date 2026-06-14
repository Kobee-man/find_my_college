"""静态权威名单 → level_tags 通用打标签。

数据正确性优先:按校名精确匹配 + 更名映射,全半角括号兼容,
未匹配项一律列出待人工核查,绝不模糊套用。幂等、不破坏已有标签。
"""
from yanjing.db import get_conn


def _variants(name):
    return {name, name.replace("（", "(").replace("）", ")")}


def tag_universities(tag: str, names: list, renamed: dict, dry: bool, split: dict = None):
    """给名单中的院校追加 tag 标签。

    tag: 标签名(如 "985" / "211" / "双一流")
    names: 权威名单(原始名,可能含旧名)
    renamed: 旧名 → 库内现名 映射
    split: 一校拆多校区映射,名单单一名 → 库内多个现名(均打标签)
    dry: True 仅对账不写库
    返回 missing 列表(未匹配的名单项)。
    """
    split = split or {}
    # 展开:更名映射 + 一对多拆分,得到库内实际目标名集合
    targets = set()
    for n in names:
        if n in split:
            targets.update(split[n])
        else:
            targets.add(renamed.get(n, n))
    targets = sorted(targets)
    conn = get_conn()
    conn.autocommit = False
    cur = conn.cursor()

    matched, missing, already, to_tag = [], [], [], []
    for name in targets:
        cur.execute(
            "SELECT id, name, level_tags FROM university WHERE name = ANY(%s)",
            (list(_variants(name)),),
        )
        row = cur.fetchone()
        if not row:
            missing.append(name)
            continue
        uid, dbname, tags = row
        matched.append(dbname)
        if tags and tag in tags:
            already.append(dbname)
        else:
            to_tag.append(uid)

    print(f"[{tag}] 名单 {len(names)} | 匹配 {len(matched)} | 已有 {len(already)} "
          f"| 待打 {len(to_tag)} | 未匹配 {len(missing)}")
    if missing:
        print(f"--- [{tag}] 未匹配(需人工核查) ---")
        for m in missing:
            print("  ", m)

    if dry:
        print("[dry-run] 未写库")
        conn.close()
        return missing

    for uid in to_tag:
        cur.execute(
            "UPDATE university "
            "SET level_tags = array_append(COALESCE(level_tags, ARRAY[]::varchar[]), %s), "
            "    updated_at = now() "
            "WHERE id = %s "
            "  AND (level_tags IS NULL OR NOT (level_tags @> ARRAY[%s]::varchar[]))",
            (tag, uid, tag),
        )
    conn.commit()
    print(f"[{tag}] 新增 {len(to_tag)} 所标签")
    conn.close()
    return missing
