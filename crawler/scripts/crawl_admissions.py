"""多源录取数据采集 + 加权仲裁 · 主流程。

管线:
  各源适配器产出候选 → 落 raw_document → 写 admission_candidate(带源+权重快照)
    → 按 (offering, year) 逐组加权仲裁 → 写 admission_data(verified=FALSE)

═══════════════════════════════════════════════════════════════════════
  数据正确性说明:
  - 本批"先搭框架",注册的是【演示适配器】(DEMO_*),源名以"【演示】"开头、
    reliability=1,用于端到端验证仲裁管线,**非真实分数线**,可一键清除(见下)。
  - 真实源(官网/机构)适配器留 TODO,接入后从 SOURCE_ADAPTERS 注册即可,
    管线、仲裁、权重逻辑无需改动。
  - 权重来自 yanjing/source_weights.py(★改那里调比重)。
═══════════════════════════════════════════════════════════════════════

用法:
  python -m scripts.crawl_admissions --dry    # 跑适配器+仲裁,只打印不写库
  python -m scripts.crawl_admissions          # 写库
  python -m scripts.crawl_admissions --purge-demo  # 清除演示源及其候选
"""
import argparse
import sys

sys.path.insert(0, ".")

from yanjing.db import (
    get_conn, ensure_data_source, save_candidate,
    load_candidates, distinct_candidate_keys, upsert_admission_arbitrated,
)
from yanjing.source_weights import weight_of
from yanjing.arbitrate import Candidate, arbitrate
from yanjing.clean import parse_score_line, parse_count


# ──────────────────────────────────────────────────────────────────
#  源适配器:每个源一个函数,返回 [(offering_id, year, values_dict), ...]
#  values_dict 字段经 clean.py 校验。新增真实源 → 在此实现并注册到 SOURCE_ADAPTERS。
# ──────────────────────────────────────────────────────────────────

def demo_official(conn):
    """【演示】官网源:对北大计算机学硕(offering 1)报 2025 分数线 350。"""
    return [(1, 2025, {"score_line_total": parse_score_line("350"),
                       "plan_count": parse_count("42"),
                       "applied_count": parse_count("600")})]


def demo_forum(conn):
    """【演示】论坛源:同一 offering/年报 355(与官网冲突),权重低应落败。"""
    return [(1, 2025, {"score_line_total": parse_score_line("355"),
                       "applied_count": parse_count("610")})]


def yzw_official(conn):
    """研招网(yz.chsi.com.cn)官方招生计划/复试线源 · 接入骨架。

    思路挪用(MIT):Hthing/yzw —— scrapy 遍历研招网专业目录列表页→详情页,
    抽取 招生单位/院系/专业/研究方向/拟招人数 等字段。本函数按本项目
    (offering_id, year, values) 契约产出候选,交由既有仲裁链路决出正式值。

    ★ 需本地联网运行(当前环境到 yz.chsi.com.cn 受限;研招网反爬强,
      设计文档约定"遇强验证转人工"),故此处仅留字段映射骨架,不含实抓。
    映射:院校代码→university.code→university_id→按 (major,college) 定位 offering_id;
         拟招人数→plan_count、复试线→score_line_total,均过 clean.py 校验。

    实抓接入后返回形如:
      [(offering_id, year, {"plan_count": parse_count(x),
                            "score_line_total": parse_score_line(y)}), ...]
    """
    # TODO(本地联网): 用 requests/scrapy 拉取研招网专业目录,解析后按上述映射产出候选。
    return []


# 源注册表:(显示名, source_type, 适配器函数)
# source_type 决定权重(source_weights.py)。真实源接入后追加于此。
SOURCE_ADAPTERS = [
    ("【演示】官网", "official", demo_official),
    ("【演示】论坛", "forum", demo_forum),
    # 研招网官方源:骨架已接入(当前返回空,需本地联网填充实抓)。
    ("研招网", "official", yzw_official),
    # TODO 其它真实源,例如:
    # ("某考研机构",  "agency",   parse_xx_agency),
]


def collect_and_stage(conn, dry: bool):
    """跑所有适配器,把候选写入 admission_candidate(dry 时只打印)。"""
    n = 0
    for name, stype, fn in SOURCE_ADAPTERS:
        weight = weight_of(stype)
        reliability = 1 if name.startswith("【演示】") else 3
        src_id = None if dry else ensure_data_source(
            conn, name, None, stype, reliability, weight)
        for offering_id, year, values in fn(conn):
            print(f"  候选 src='{name}'(w={weight}) offering={offering_id} "
                  f"year={year} {values}")
            if not dry:
                save_candidate(conn, offering_id, year, src_id, weight, values)
            n += 1
    return n


def run_arbitration(conn, dry: bool):
    """对候选表逐 (offering, year) 仲裁,写正式表(dry 时只打印)。"""
    stats = {"insert": 0, "update": 0, "protected": 0, "contested": 0}
    if dry:
        # dry 模式候选未入库,无法从库读;直接对本次适配器产出在内存仲裁
        print("  [dry] 候选未入库,跳过基于库的仲裁(正式跑时执行)")
        return stats
    for offering_id, year in distinct_candidate_keys(conn):
        rows = load_candidates(conn, offering_id, year)
        cands = [Candidate(r["source_id"], r["source_weight"],
                           {k: r[k] for k in (
                               "plan_count", "enrolled_count", "applied_count",
                               "recommended_cnt", "score_line_total",
                               "apply_admit_ratio")},
                           r["crawled_at"]) for r in rows]
        res = arbitrate(cands)
        if res["contested"]:
            stats["contested"] += 1
        action = upsert_admission_arbitrated(
            conn, offering_id, year, res["values"], res["winner_source"])
        stats[action] += 1
        flag = " [有分歧]" if res["contested"] else ""
        print(f"  仲裁 offering={offering_id} year={year} → {action} "
              f"胜出源={res['winner_source']} 分数线={res['values'].get('score_line_total')}{flag}")
    return stats


def purge_demo(conn):
    """清除演示源及其候选(真实数据不受影响)。"""
    with conn.cursor() as cur:
        cur.execute("SELECT id FROM data_source WHERE name LIKE '【演示】%'")
        ids = [r[0] for r in cur.fetchall()]
        if not ids:
            print("无演示源")
            return
        cur.execute("DELETE FROM admission_candidate WHERE source_id = ANY(%s)", (ids,))
        # 正式表中由演示源胜出的行(verified=FALSE)一并清掉
        cur.execute("DELETE FROM admission_data WHERE source_id = ANY(%s) "
                    "AND verified = FALSE", (ids,))
        cur.execute("DELETE FROM data_source WHERE id = ANY(%s)", (ids,))
    conn.commit()
    print(f"已清除 {len(ids)} 个演示源及其候选/未核验正式行")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true", help="只打印不写库")
    ap.add_argument("--purge-demo", action="store_true", help="清除演示源数据")
    args = ap.parse_args()

    conn = get_conn()
    conn.autocommit = False
    try:
        if args.purge_demo:
            purge_demo(conn)
            return
        print("=== 采集候选 ===")
        n = collect_and_stage(conn, args.dry)
        if not args.dry:
            conn.commit()
        print(f"候选 {n} 条")
        print("=== 加权仲裁 ===")
        stats = run_arbitration(conn, args.dry)
        if not args.dry:
            conn.commit()
        print("完成:", stats)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    main()
