"""网站减负 · 仅保留 985 / 211 / 双一流院校。

本站定位「双一流择校」,研招网全量入库的约 939 所硕士招生单位中,
非双一流的约 790 所拖慢查询、稀释体验 —— 本脚本按 level_tags 物理删除它们
及其全部关联数据,库从 ~939 收敛到 147 所(双一流为 985⊂211⊂双一流 的超集)。

保留判据:level_tags 与 {985,211,双一流} 有交集即保留。

★★★ 不可逆 ★★★
  - 删除后无法回滚(除非重跑 crawl_yz_schools + tag_levels 重建)。
  - 强烈建议先 `--dry` 对账,必要时先 pg_dump 备份 kaoyan 库。
  - 外键无 ON DELETE CASCADE,故按依赖顺序逐表删除(child → parent)。

用法:
  python -m scripts.prune_non_shuangyiliu --dry   # 只对账,不写库
  python -m scripts.prune_non_shuangyiliu         # 实删(事务提交)
"""
import argparse
import sys

sys.path.insert(0, ".")

from yanjing.db import get_conn

KEEP_TAGS = ["985", "211", "双一流"]


def _fetch_ids(cur, sql, params=None):
    cur.execute(sql, params or ())
    return [r[0] for r in cur.fetchall()]


def run(dry: bool):
    conn = get_conn()
    conn.autocommit = False
    cur = conn.cursor()
    try:
        total = _fetch_ids(cur, "SELECT id FROM university")
        # 待删:无标签,或标签与保留集合无交集
        doomed = _fetch_ids(
            cur,
            "SELECT id FROM university "
            "WHERE level_tags IS NULL "
            "   OR NOT (level_tags && %s::varchar[])",
            (KEEP_TAGS,),
        )
        keep_n = len(total) - len(doomed)
        print(f"院校总数 {len(total)} | 保留 {keep_n} | 待删 {len(doomed)}")

        if not doomed:
            print("无非双一流院校,无需减负。")
            conn.close()
            return

        # 待删院校的招生专业(offering),其子表须先删
        offerings = _fetch_ids(
            cur, "SELECT id FROM major_offering WHERE university_id = ANY(%s)",
            (doomed,))

        # 逐表统计将删行数(对账用)
        def count(sql, params):
            cur.execute(sql, params)
            return cur.fetchone()[0]

        plan = [
            ("user_favorite",
             "DELETE FROM user_favorite WHERE university_id = ANY(%s)", (doomed,),
             count("SELECT count(*) FROM user_favorite WHERE university_id = ANY(%s)", (doomed,))),
            ("discipline_assessment",
             "DELETE FROM discipline_assessment WHERE university_id = ANY(%s)", (doomed,),
             count("SELECT count(*) FROM discipline_assessment WHERE university_id = ANY(%s)", (doomed,))),
        ]
        if offerings:
            plan += [
                ("admission_data",
                 "DELETE FROM admission_data WHERE offering_id = ANY(%s)", (offerings,),
                 count("SELECT count(*) FROM admission_data WHERE offering_id = ANY(%s)", (offerings,))),
                ("admission_candidate",
                 "DELETE FROM admission_candidate WHERE offering_id = ANY(%s)", (offerings,),
                 count("SELECT count(*) FROM admission_candidate WHERE offering_id = ANY(%s)", (offerings,))),
                ("exam_requirements",
                 "DELETE FROM exam_requirements WHERE offering_id = ANY(%s)", (offerings,),
                 count("SELECT count(*) FROM exam_requirements WHERE offering_id = ANY(%s)", (offerings,))),
                ("major_offering",
                 "DELETE FROM major_offering WHERE id = ANY(%s)", (offerings,),
                 len(offerings)),
            ]
        plan.append(
            ("university",
             "DELETE FROM university WHERE id = ANY(%s)", (doomed,), len(doomed)))

        print("--- 将删行数(按依赖顺序) ---")
        for name, _, _, n in plan:
            print(f"  {name:<22} {n}")

        if dry:
            print("[dry-run] 未写库。孤立 major 行不删(学科目录与学校解耦,无害)。")
            conn.close()
            return

        for name, sql, params, _ in plan:
            cur.execute(sql, params)
        conn.commit()
        print(f"=== 减负完成:删除 {len(doomed)} 所非双一流院校,保留 {keep_n} 所 ===")
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true", help="只对账不写库")
    args = ap.parse_args()
    run(args.dry)
