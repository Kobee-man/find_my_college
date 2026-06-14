"""录取数据(复试线/报录比)CSV 录入工具。

读 crawler/data/admissions_seed.csv → 按院校代码定位 university →
找/建 major + major_offering → 经多源仲裁链路写 admission_data(source=official)。

数据正确性:
  - 来源标 official(权重 0.9),但仲裁产出一律 verified=FALSE(待人工核验)。
  - 已 verified=TRUE 的种子/人工行受保护,不被覆盖。
  - 数值经 clean 校验(分数 0-500,人数非负);留空按 NULL,不臆造。
  - EXAMPLE_ 前缀行(模板示范)自动跳过。

用法:
  python -m scripts.import_admissions --dry   # 预览
  python -m scripts.import_admissions         # 写库
"""
import argparse
import csv
import os
import sys

sys.path.insert(0, ".")

from yanjing.db import (
    get_conn, ensure_data_source, find_univ_id_by_code,
    find_or_create_major, find_or_create_offering,
    save_candidate, load_candidates, upsert_admission_arbitrated,
)
from yanjing.source_weights import weight_of
from yanjing.arbitrate import Candidate, arbitrate
from yanjing.clean import parse_score_line, parse_count

CSV_PATH = os.path.join("data", "admissions_seed.csv")

# 专业名 → 学科代码(MVP 常见专业;未知留 None,不影响入库)
DISCIPLINE_CODE = {
    "计算机科学与技术": "0812",
    "软件工程": "0835",
    "电子科学与技术": "0809",
    "电子信息": "0854",
    "金融": "0251",
    "新闻与传播": "0552",
    "机械": "0855",
    "工商管理": "1202",
}


def parse_ratio(applied, enrolled, given):
    """报录比:优先用填写值,否则 applied/enrolled 派生。异常返回 None。"""
    if given is not None and str(given).strip():
        try:
            v = float(given)
            return v if 0 < v <= 1000 else None
        except ValueError:
            return None
    if applied and enrolled and enrolled > 0:
        v = round(applied / enrolled, 2)
        return v if v <= 1000 else None
    return None


def read_rows():
    rows = []
    with open(CSV_PATH, encoding="utf-8") as f:
        for raw in f:
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("univ_code,"):   # 表头
                continue
            cells = next(csv.reader([line]))
            if not cells or cells[0].startswith("EXAMPLE_"):
                continue
            rows.append(cells)
    return rows


def run(dry):
    rows = read_rows()
    print(f"待录入有效行: {len(rows)}")
    if not rows:
        print("(CSV 中暂无有效数据行 —— 仅模板/示范行。填入真实值后再跑。)")
        return

    conn = get_conn()
    conn.autocommit = False
    try:
        src_id = None if dry else ensure_data_source(
            conn, "人工录入(官方核实)", None, "official", 5, weight_of("official"))
        weight = weight_of("official")
        touched = set()
        stats = {"candidate": 0, "skip_no_univ": 0, "bad": 0}

        for cells in rows:
            (code, major_name, degree, college, year,
             score, plan, applied, enrolled, ratio, note) = (cells + [""] * 11)[:11]
            uid = find_univ_id_by_code(conn, code.strip()) if True else None
            if uid is None:
                print(f"  跳过:院校代码 {code} 不在库中")
                stats["skip_no_univ"] += 1
                continue
            y = parse_count(year)
            if y is None:
                stats["bad"] += 1
                continue
            values = {
                "score_line_total": parse_score_line(score),
                "plan_count": parse_count(plan),
                "applied_count": parse_count(applied),
                "enrolled_count": parse_count(enrolled),
            }
            values["apply_admit_ratio"] = parse_ratio(
                values["applied_count"], values["enrolled_count"], ratio)
            print(f"  {code} {major_name}/{degree} {y}: 线={values['score_line_total']} "
                  f"报录比={values['apply_admit_ratio']}")
            if dry:
                stats["candidate"] += 1
                continue
            disc = DISCIPLINE_CODE.get(major_name.strip())
            major_id = find_or_create_major(conn, disc, major_name.strip(), degree.strip())
            off_id = find_or_create_offering(conn, uid, major_id, college.strip())
            save_candidate(conn, off_id, y, src_id, weight, values)
            touched.add((off_id, y))
            stats["candidate"] += 1

        if dry:
            print("统计(dry):", stats)
            print("[dry] 未写库")
            return

        conn.commit()
        # 仲裁:对本次涉及的 (offering, year)
        arb = {"insert": 0, "update": 0, "protected": 0}
        for off_id, y in touched:
            rows_c = load_candidates(conn, off_id, y)
            cands = [Candidate(r["source_id"], r["source_weight"],
                               {k: r[k] for k in (
                                   "plan_count", "enrolled_count", "applied_count",
                                   "recommended_cnt", "score_line_total",
                                   "apply_admit_ratio")}, r["crawled_at"])
                     for r in rows_c]
            res = arbitrate(cands)
            action = upsert_admission_arbitrated(
                conn, off_id, y, res["values"], res["winner_source"])
            arb[action] = arb.get(action, 0) + 1
        conn.commit()
        print("录入统计:", stats, "| 仲裁:", arb)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true")
    args = ap.parse_args()
    run(args.dry)
