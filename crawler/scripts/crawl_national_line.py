"""考研国家线采集 + 多源加权仲裁 · 主流程。

国家线 = 按学科门类的总分基准线,维度 (年份, 学科门类, 学位类型)。
管线:各源适配器 → raw_document → national_line_candidate(带权重快照)
      → 逐 (年,门类,学位类型) 仲裁 → national_score_line(verified=FALSE)。

═══════════════════════════════════════════════════════════════════════
  数据正确性说明:
  - 首批源 koolearn(机构 agency, w=0.7),HTML 表格解析,**非官方权威源**。
    所采数字疑似平滑示例值(每年规则递增),一律 verified=FALSE,待官方源交叉校验。
  - 权重来自 yanjing/source_weights.py(★改那里调比重)。
  - 真实官方源(研招网 PDF / 教育部)接入后在 SOURCE_ADAPTERS 注册,仲裁自动按权重决出。
═══════════════════════════════════════════════════════════════════════

用法:
  python -m scripts.crawl_national_line --dry   # 解析+打印,不写库
  python -m scripts.crawl_national_line         # 写库
"""
import argparse
import re
import sys
import urllib.request

sys.path.insert(0, ".")

from yanjing.db import (
    get_conn, ensure_data_source, save_raw_document,
    save_national_candidate, distinct_national_keys,
    load_national_candidates, upsert_national_arbitrated,
)
from yanjing.source_weights import weight_of
from yanjing.arbitrate import Candidate, arbitrate_field
from yanjing.clean import parse_score_line

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")

# 表头"类型"列文本 → 归一化学位类型
DEGREE_MAP = {"学术学位类": "学术学位", "专业学位类": "专业学位",
              "学术学位": "学术学位", "专业学位": "专业学位"}


def _fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    raw = urllib.request.urlopen(req, timeout=20).read()
    for enc in ("utf-8", "gb18030", "gbk"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", "replace")


def _largest_table_rows(html):
    tabs = re.findall(r"<table.*?</table>", html, re.S | re.I)
    if not tabs:
        return []
    big = max(tabs, key=len)
    rows = []
    for tr in re.findall(r"<tr.*?</tr>", big, re.S | re.I):
        cells = [re.sub(r"<.*?>", "", c).strip()
                 for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, re.S | re.I)]
        cells = [c for c in cells if c]
        if cells:
            rows.append(cells)
    return rows


# ──────────────────────────────────────────────────────────────────
#  源适配器:返回 (raw_html, records)
#  records: [(year, discipline, degree_type, total_line), ...]
# ──────────────────────────────────────────────────────────────────

def adapter_koolearn():
    """新东方在线:历年国家线表 学科门类|类型|2022|2023|2024。"""
    url = "https://m.koolearn.com/kaoyan/20250207/1802339.html"
    html = _fetch(url)
    rows = _largest_table_rows(html)
    if not rows:
        return url, html, []
    header = rows[0]
    # 找出年份列:表头中形如 2022年/2023年 的列索引 → 年份
    year_cols = {}
    for i, h in enumerate(header):
        m = re.search(r"(20\d{2})", h)
        if m:
            year_cols[i] = int(m.group(1))
    records = []
    for r in rows[1:]:
        if len(r) < 2:
            continue
        discipline = r[0].strip()
        degree = DEGREE_MAP.get(r[1].strip())
        if not degree:
            continue
        for ci, year in year_cols.items():
            if ci < len(r):
                line = parse_score_line(r[ci])  # 0-500 校验,非法→None
                if line is not None:
                    records.append((year, discipline, degree, line))
    return url, html, records


def adapter_moe_2024():
    """教育部 2024 国家线(A区),多源交叉核对的权威值。见 national_line_2024.py。

    数据已固化在数据文件(非现抓,因官方页图片化),原文出处记入 raw_document。
    source_type=official(w=0.9),用于修正低权重机构源的疑似错误值。
    """
    from yanjing.national_line_2024 import NATIONAL_LINE_2024_A, SOURCE_URL
    records = [(2024, disc, degree, line)
               for (disc, degree, line) in NATIONAL_LINE_2024_A]
    raw = "教育部 2024 国家线A区,多源交叉核对。出处:" + SOURCE_URL
    return SOURCE_URL, raw, records


# 源注册表:(显示名, source_type, 适配器函数)。后续加官方源追加于此。
SOURCE_ADAPTERS = [
    ("新东方在线", "agency", adapter_koolearn),
    ("教育部国家线(交叉核对)", "official", adapter_moe_2024),
]


def collect(conn, dry):
    n = 0
    for name, stype, fn in SOURCE_ADAPTERS:
        weight = weight_of(stype)
        url, html, records = fn()
        print(f"  源 '{name}'(type={stype}, w={weight}) 解析 {len(records)} 条")
        if dry:
            for rec in records[:6]:
                print("   ", rec)
            print("    ...(dry 仅示意)" if len(records) > 6 else "")
            n += len(records)
            continue
        src_id = ensure_data_source(conn, name, url, stype, 3, weight)
        raw_doc_id, _ = save_raw_document(conn, src_id, url, "html", html)
        for (year, disc, degree, line) in records:
            save_national_candidate(conn, year, disc, degree, line,
                                    src_id, weight, raw_doc_id)
            n += 1
    return n


def arbitrate_all(conn):
    stats = {"insert": 0, "update": 0, "protected": 0, "contested": 0}
    for year, disc, degree in distinct_national_keys(conn):
        rows = load_national_candidates(conn, year, disc, degree)
        cands = [Candidate(r["source_id"], r["source_weight"],
                           {"total_line": r["total_line"]}, r["crawled_at"])
                 for r in rows]
        val, src, contested = arbitrate_field(cands, "total_line")
        if contested:
            stats["contested"] += 1
        action = upsert_national_arbitrated(conn, year, disc, degree, val, src)
        stats[action] += 1
    return stats


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true", help="只解析打印,不写库")
    args = ap.parse_args()

    conn = get_conn()
    conn.autocommit = False
    try:
        print("=== 采集候选 ===")
        n = collect(conn, args.dry)
        if args.dry:
            print(f"[dry] 共解析 {n} 条,未写库")
            return
        conn.commit()
        print(f"候选 {n} 条已入库")
        print("=== 加权仲裁 ===")
        stats = arbitrate_all(conn)
        conn.commit()
        print("完成:", stats)
        print("注:首批 agency 源,verified=FALSE,待官方源交叉校验。")
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    main()
