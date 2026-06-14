"""研招网院校库采集 · 主流程。

管线(对齐 docs/04-crawler.md):
  遍历 /wap/sch/search 各页
    → 落 raw_document(原文留存 + content_hash 去重/增量)
    → 抽取字段 + 清洗校验
    → upsert university(权威源,verified 概念由 data_source.reliability=5 体现)

用法:
  python -m scripts.crawl_yz_schools           # 全量
  python -m scripts.crawl_yz_schools --limit 2 # 只跑前 2 页(冒烟)
"""
import argparse
import sys

sys.path.insert(0, ".")

from yanjing.db import (
    get_conn, ensure_data_source, save_raw_document, upsert_university,
)
from yanjing.region import province_to_region
from yanjing.clean import normalize_university_name
from yanjing.yz_client import iter_all_schools, SCH_SEARCH


def extract_school(s: dict):
    """API dict → university 字段。校验失败的记录返回 None(丢弃,不污染)。"""
    code = (s.get("yxdm") or "").strip()
    name = normalize_university_name(s.get("dwmc"))
    # 院校代码与校名是关键键,缺任一即视为脏数据
    if not code or not name:
        return None
    province = (s.get("ssmc") or "").strip() or None
    region = province_to_region(province)
    # zhx = 自划线(34 所)。研招网为权威源,直接采信布尔值
    is_autonomous = bool(s.get("zhx"))
    return {
        "code": code, "name": name, "province": province,
        "region": region, "is_autonomous": is_autonomous,
    }


def run(limit_pages: int):
    conn = get_conn()
    conn.autocommit = False
    source_id = ensure_data_source(
        conn, "研招网", "https://yz.chsi.com.cn", "crawl", 5)

    stats = {"pages": 0, "skipped_pages": 0, "insert": 0, "update": 0, "dropped": 0}
    try:
        for start, raw, lst in iter_all_schools(max_pages=limit_pages):
            stats["pages"] += 1
            page_url = f"{SCH_SEARCH}?start={start}"
            _, is_new = save_raw_document(conn, source_id, page_url, "json", raw)
            if not is_new:
                # 页面内容未变(hash 命中)→ 增量跳过
                stats["skipped_pages"] += 1
                conn.commit()
                print(f"[skip] start={start} 内容未变,跳过")
                continue
            for s in lst:
                rec = extract_school(s)
                if rec is None:
                    stats["dropped"] += 1
                    continue
                action = upsert_university(
                    conn, rec["code"], rec["name"], rec["province"],
                    rec["region"], rec["is_autonomous"])
                stats[action] += 1
            conn.commit()
            print(f"[ok] start={start} 本页 {len(lst)} 条已入库")
        print("=== 完成:", stats)
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=60, help="最大页数(每页20条)")
    args = ap.parse_args()
    run(args.limit)
