"""第四轮学科评估采集 · 教育部官方 PDF。

数据源(权威):教育部《全国高校学科评估结果》PDF(2017,第四轮),113 页全学科。
  http://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/201712/P020171228506450281540.pdf

支撑"按专业搜学校":学科 → 开设学校 + 评估等级。网站减负后库内即全部双一流,
本批**保留全部双一流**(985⊂211⊂双一流),覆盖 985/双一流院校缺失的一级学科评估。

解析要点:
  - 每页左右双列,必须按 x 坐标裁切分列(crop),否则左右列混行。
  - 每列内"等级承上":A+ 行带等级,其后无等级的行沿用上一个等级。
  - 学校代码(10001)精确匹配 university.code,无歧义。

用法:
  python -m scripts.crawl_discipline_eval --dry   # 解析统计,不写库
  python -m scripts.crawl_discipline_eval         # 写库(全部双一流)
"""
import argparse
import os
import re
import sys
import urllib.request

sys.path.insert(0, ".")

import pdfplumber

from yanjing.db import (
    get_conn, ensure_data_source, save_raw_document,
    find_univ_id_by_code, is_tagged, upsert_assessment,
)
from yanjing.clean import VALID_GRADES
from yanjing.source_weights import weight_of

PDF_URL = ("http://www.moe.gov.cn/jyb_xwfb/gzdt_gzdt/s5987/201712/"
           "P020171228506450281540.pdf")
UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
ROUND = "第四轮"

GRADES_ORDERED = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-"]
# 行首等级匹配(全/半角 +-)
GRADE_RE = re.compile(r"^(A\+|A-|A|B\+|B-|B|C\+|C-|C)")
DISC_RE = re.compile(r"一级学科代码及名称[：:]\s*(\d{4})\s+([一-龥]+)")
# 学校代码 + 校名(代码 5 位,校名中文/括号)
SCHOOL_RE = re.compile(r"(\d{5})\s+([一-龥（）()]+)")


def download_pdf(path):
    req = urllib.request.Request(PDF_URL, headers={"User-Agent": UA})
    data = urllib.request.urlopen(req, timeout=40).read()
    with open(path, "wb") as f:
        f.write(data)
    return data


def parse_column_lines(lines):
    """解析单列文本行,产出 (grade, code, school)。处理等级承上。"""
    out = []
    cur_grade = None
    for ln in lines:
        ln = ln.strip()
        if not ln:
            continue
        g = GRADE_RE.match(ln)
        if g:
            cur_grade = g.group(1).replace("＋", "+").replace("－", "-")
        # 行内可能多个学校(通常一个),逐个抓代码+校名
        for code, name in SCHOOL_RE.findall(ln):
            if cur_grade in VALID_GRADES:
                out.append((cur_grade, code, name.strip()))
    return out


def parse_pdf(pdf_path):
    """解析整本 PDF,返回 [(disc_code, disc_name, grade, school_code, school_name)]。

    标题(一级学科)横跨整页 → 用全宽文本提取,避免按列裁切把"…与技术"截断。
    学校列表是左右双列 → 按 x 坐标裁切分列解析。
    """
    records = []
    cur_disc_code = cur_disc_name = None
    with pdfplumber.open(pdf_path) as pdf:
        for pg in pdf.pages:
            w, h = pg.width, pg.height
            # 1) 全宽找学科标题(可能本页换了新学科)
            full = pg.extract_text() or ""
            m = DISC_RE.search(full)
            if m:
                cur_disc_code, cur_disc_name = m.group(1), m.group(2)
            if not cur_disc_name:
                continue
            # 2) 学校列表按列裁切
            left = (pg.crop((0, 0, w / 2, h)).extract_text() or "")
            right = (pg.crop((w / 2, 0, w, h)).extract_text() or "")
            for col in (left, right):
                for grade, scode, sname in parse_column_lines(col.splitlines()):
                    records.append((cur_disc_code, cur_disc_name, grade, scode, sname))
    return records


def run(dry):
    tmp = "_tmp_xkpg4.pdf"
    print("下载 PDF ...")
    raw = download_pdf(tmp)
    print(f"PDF {len(raw)} bytes,解析中 ...")
    records = parse_pdf(tmp)
    print(f"解析出 {len(records)} 条评估记录(全部院校)")

    conn = get_conn()
    conn.autocommit = False
    try:
        src_id = None if dry else ensure_data_source(
            conn, "教育部学位中心(第四轮学科评估)",
            "https://www.cdgdc.edu.cn", "official", 5, weight_of("official"))
        if not dry:
            save_raw_document(conn, src_id, PDF_URL, "pdf",
                              f"第四轮学科评估 PDF,{len(records)} 条")

        stats = {"insert": 0, "update": 0, "skip_no_univ": 0,
                 "skip_not_sy": 0, "skip_bad_grade": 0}
        disc_seen = {}
        for dcode, dname, grade, scode, sname in records:
            if grade not in VALID_GRADES:
                stats["skip_bad_grade"] += 1
                continue
            uid = find_univ_id_by_code(conn, scode) if not dry else _dry_uid(conn, scode)
            if uid is None:
                stats["skip_no_univ"] += 1
                continue
            if not is_tagged(conn, uid, "双一流"):
                stats["skip_not_sy"] += 1
                continue
            disc_seen[dname] = disc_seen.get(dname, 0) + 1
            if dry:
                stats["insert"] += 1
                continue
            action = upsert_assessment(conn, uid, dcode, dname, ROUND, grade)
            stats[action] += 1
        if not dry:
            conn.commit()
        print("统计:", stats)
        print(f"覆盖学科数: {len(disc_seen)}")
        # 抽样:计算机
        cs = [d for d in disc_seen if "计算机" in d]
        if cs:
            print(f"  含计算机的学科: {cs}")
        if dry:
            print("[dry] 未写库")
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()
        if os.path.exists(tmp):
            os.remove(tmp)


# dry 模式也要查库判断 211,这里复用真实查询(只读)
def _dry_uid(conn, code):
    return find_univ_id_by_code(conn, code)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true", help="解析统计,不写库")
    args = ap.parse_args()
    run(args.dry)
