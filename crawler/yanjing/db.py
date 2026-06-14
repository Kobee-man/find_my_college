"""数据库连接 + 落地。

与后端共用 kaoyan 库。所有抓取数据先写 verified=FALSE(暂存),
待人工核验后再置 TRUE —— 程序绝不自动产出权威数据。
"""
import hashlib
import os

import psycopg2
from dotenv import load_dotenv

load_dotenv()


def get_conn():
    return psycopg2.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=os.getenv("DB_PORT", "5432"),
        dbname=os.getenv("DB_NAME", "kaoyan"),
        user=os.getenv("DB_USER", "postgres"),
        password=os.getenv("DB_PASSWORD", ""),
    )


def content_hash(text: str) -> str:
    """页面内容哈希,用于增量判断与去重。"""
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def ensure_data_source(conn, name: str, url: str, source_type: str,
                       reliability: int, weight: float = None) -> int:
    """幂等取得数据来源 id。reliability 1-5(旧);weight 0.0-1.0(多源仲裁依据)。

    已存在的源也会同步 weight —— 改了 source_weights.py 重跑即可刷新库内权重。
    """
    with conn.cursor() as cur:
        cur.execute("SELECT id FROM data_source WHERE name = %s", (name,))
        row = cur.fetchone()
        if row:
            if weight is not None:
                cur.execute("UPDATE data_source SET weight = %s WHERE id = %s",
                            (weight, row[0]))
            return row[0]
        cur.execute(
            "INSERT INTO data_source (name, url, source_type, reliability, weight) "
            "VALUES (%s, %s, %s, %s, %s) RETURNING id",
            (name, url, source_type, reliability, weight),
        )
        return cur.fetchone()[0]


def upsert_university(conn, code, name, province, region, is_autonomous):
    """按 code 落院校。

    数据正确性优先:
    - 新院校 → 插入(权威源:研招网)。
    - 已存在 → 只用 COALESCE 补 NULL 字段,绝不覆盖已核验的种子值
      (如种子的 name_en / city / intro / level_tags)。
    返回 ('insert' | 'update')。
    """
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO university (code, name, province, region, is_autonomous)
            VALUES (%s, %s, %s, %s, %s)
            ON CONFLICT (code) DO UPDATE SET
                name          = COALESCE(university.name, EXCLUDED.name),
                province      = COALESCE(university.province, EXCLUDED.province),
                region        = COALESCE(university.region, EXCLUDED.region),
                is_autonomous = COALESCE(university.is_autonomous, EXCLUDED.is_autonomous),
                updated_at    = now()
            RETURNING (xmax = 0) AS inserted
            """,
            (code, name, province, region, is_autonomous),
        )
        return "insert" if cur.fetchone()[0] else "update"


def save_raw_document(conn, source_id: int, url: str, content_type: str, raw: str):
    """落原始页面。返回 (raw_doc_id, is_new)。

    content_hash 已存在 → 页面未变,返回 is_new=False,调用方可跳过抽取。
    """
    h = content_hash(raw)
    with conn.cursor() as cur:
        cur.execute("SELECT id FROM raw_document WHERE content_hash = %s", (h,))
        row = cur.fetchone()
        if row:
            return row[0], False
        cur.execute(
            "INSERT INTO raw_document (source_id, url, content_type, raw_content, content_hash) "
            "VALUES (%s, %s, %s, %s, %s) RETURNING id",
            (source_id, url, content_type, raw, h),
        )
        return cur.fetchone()[0], True


def save_candidate(conn, offering_id, year, source_id, source_weight, values: dict,
                   raw_doc_id=None):
    """写一条多源候选(admission_candidate)。

    同 (offering, year, source) 已存在 → 更新为最新值(同源以新数据为准)。
    values: {plan_count, enrolled_count, applied_count, recommended_cnt,
             score_line_total, apply_admit_ratio} 缺字段置 NULL。
    """
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO admission_candidate
              (offering_id, year, plan_count, enrolled_count, applied_count,
               recommended_cnt, score_line_total, apply_admit_ratio,
               source_id, raw_doc_id, source_weight)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT (offering_id, year, source_id) DO UPDATE SET
               plan_count        = EXCLUDED.plan_count,
               enrolled_count    = EXCLUDED.enrolled_count,
               applied_count     = EXCLUDED.applied_count,
               recommended_cnt   = EXCLUDED.recommended_cnt,
               score_line_total  = EXCLUDED.score_line_total,
               apply_admit_ratio = EXCLUDED.apply_admit_ratio,
               raw_doc_id        = EXCLUDED.raw_doc_id,
               source_weight     = EXCLUDED.source_weight,
               crawled_at        = now()
            """,
            (offering_id, year,
             values.get("plan_count"), values.get("enrolled_count"),
             values.get("applied_count"), values.get("recommended_cnt"),
             values.get("score_line_total"), values.get("apply_admit_ratio"),
             source_id, raw_doc_id, source_weight),
        )


def load_candidates(conn, offering_id, year):
    """取某 (offering, year) 的全部候选行,供仲裁。返回 list[dict]。"""
    with conn.cursor() as cur:
        cur.execute(
            """
            SELECT source_id, source_weight, plan_count, enrolled_count,
                   applied_count, recommended_cnt, score_line_total,
                   apply_admit_ratio, crawled_at
            FROM admission_candidate
            WHERE offering_id = %s AND year = %s
            """,
            (offering_id, year),
        )
        cols = ["source_id", "source_weight", "plan_count", "enrolled_count",
                "applied_count", "recommended_cnt", "score_line_total",
                "apply_admit_ratio", "crawled_at"]
        return [dict(zip(cols, r)) for r in cur.fetchall()]


def distinct_candidate_keys(conn):
    """候选表里所有 (offering_id, year) 组合,供逐组仲裁。"""
    with conn.cursor() as cur:
        cur.execute("SELECT DISTINCT offering_id, year FROM admission_candidate "
                    "ORDER BY offering_id, year")
        return cur.fetchall()


def upsert_admission_arbitrated(conn, offering_id, year, values: dict, winner_source):
    """把仲裁结果写正式表 admission_data。

    数据正确性优先:**已 verified=TRUE 的行(种子/人工核验)绝不被自动覆盖**。
    仲裁产出一律标 verified=FALSE,待人工核验后再置 TRUE。
    返回 'insert' | 'update' | 'protected'(命中已核验行,跳过)。
    """
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id, verified FROM admission_data WHERE offering_id = %s AND year = %s",
            (offering_id, year),
        )
        row = cur.fetchone()
        if row and row[1] is True:
            return "protected"   # 已人工核验,保护不动
        cur.execute(
            """
            INSERT INTO admission_data
              (offering_id, year, plan_count, enrolled_count, applied_count,
               recommended_cnt, score_line_total, apply_admit_ratio,
               source_id, verified, crawled_at)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s, FALSE, now())
            ON CONFLICT (offering_id, year) DO UPDATE SET
               plan_count        = EXCLUDED.plan_count,
               enrolled_count    = EXCLUDED.enrolled_count,
               applied_count     = EXCLUDED.applied_count,
               recommended_cnt   = EXCLUDED.recommended_cnt,
               score_line_total  = EXCLUDED.score_line_total,
               apply_admit_ratio = EXCLUDED.apply_admit_ratio,
               source_id         = EXCLUDED.source_id,
               crawled_at        = now()
            RETURNING (xmax = 0) AS inserted
            """,
            (offering_id, year,
             values.get("plan_count"), values.get("enrolled_count"),
             values.get("applied_count"), values.get("recommended_cnt"),
             values.get("score_line_total"), values.get("apply_admit_ratio"),
             winner_source),
        )
        return "insert" if cur.fetchone()[0] else "update"


# ──────────────────────────────────────────────────────────────────
#  学科评估(discipline_assessment)
# ──────────────────────────────────────────────────────────────────

def find_univ_id_by_code(conn, code):
    """按院校代码查 university.id。无则 None。"""
    with conn.cursor() as cur:
        cur.execute("SELECT id FROM university WHERE code = %s", (code,))
        row = cur.fetchone()
        return row[0] if row else None


def is_tagged(conn, univ_id, tag):
    """院校是否含某层次标签(如 '211')。"""
    with conn.cursor() as cur:
        cur.execute("SELECT level_tags @> ARRAY[%s]::varchar[] FROM university WHERE id = %s",
                    (tag, univ_id))
        row = cur.fetchone()
        return bool(row and row[0])


def upsert_assessment(conn, univ_id, disc_code, disc_name, round_name, grade):
    """幂等写学科评估。UNIQUE(university_id, discipline_name, round) 冲突 → 更新等级。

    保护已有种子:仅当等级不同才更新(种子已是第四轮权威值,通常一致)。
    返回 'insert' | 'update'。
    """
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO discipline_assessment
              (university_id, discipline_code, discipline_name, round, grade)
            VALUES (%s,%s,%s,%s,%s)
            ON CONFLICT (university_id, discipline_name, round) DO UPDATE SET
              discipline_code = COALESCE(discipline_assessment.discipline_code, EXCLUDED.discipline_code),
              grade           = EXCLUDED.grade
            RETURNING (xmax = 0) AS inserted
            """,
            (univ_id, disc_code, disc_name, round_name, grade),
        )
        return "insert" if cur.fetchone()[0] else "update"

def save_national_candidate(conn, year, discipline, degree_type, total_line,
                            source_id, source_weight, raw_doc_id=None):
    """写一条国家线候选。同 (年,门类,学位类型,源) 已存在 → 更新为最新值。"""
    with conn.cursor() as cur:
        cur.execute(
            """
            INSERT INTO national_line_candidate
              (year, discipline, degree_type, total_line, source_id, raw_doc_id, source_weight)
            VALUES (%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT (year, discipline, degree_type, source_id) DO UPDATE SET
              total_line    = EXCLUDED.total_line,
              raw_doc_id    = EXCLUDED.raw_doc_id,
              source_weight = EXCLUDED.source_weight,
              crawled_at    = now()
            """,
            (year, discipline, degree_type, total_line, source_id, raw_doc_id, source_weight),
        )


def distinct_national_keys(conn):
    """候选表里所有 (year, discipline, degree_type),供逐组仲裁。"""
    with conn.cursor() as cur:
        cur.execute("SELECT DISTINCT year, discipline, degree_type "
                    "FROM national_line_candidate ORDER BY year, discipline, degree_type")
        return cur.fetchall()


def load_national_candidates(conn, year, discipline, degree_type):
    """取某 (年,门类,学位类型) 的全部候选,供仲裁。返回 list[dict]。"""
    with conn.cursor() as cur:
        cur.execute(
            "SELECT source_id, source_weight, total_line, crawled_at "
            "FROM national_line_candidate "
            "WHERE year=%s AND discipline=%s AND degree_type=%s",
            (year, discipline, degree_type),
        )
        cols = ["source_id", "source_weight", "total_line", "crawled_at"]
        return [dict(zip(cols, r)) for r in cur.fetchall()]


def upsert_national_arbitrated(conn, year, discipline, degree_type,
                               total_line, winner_source):
    """把国家线仲裁结果写正式表。已 verified=TRUE 的行受保护不覆盖。

    返回 'insert' | 'update' | 'protected'。
    """
    with conn.cursor() as cur:
        cur.execute(
            "SELECT verified FROM national_score_line "
            "WHERE year=%s AND discipline=%s AND degree_type=%s",
            (year, discipline, degree_type),
        )
        row = cur.fetchone()
        if row and row[0] is True:
            return "protected"
        cur.execute(
            """
            INSERT INTO national_score_line
              (year, discipline, degree_type, total_line, source_id, verified, updated_at)
            VALUES (%s,%s,%s,%s,%s, FALSE, now())
            ON CONFLICT (year, discipline, degree_type) DO UPDATE SET
              total_line = EXCLUDED.total_line,
              source_id  = EXCLUDED.source_id,
              updated_at = now()
            RETURNING (xmax = 0) AS inserted
            """,
            (year, discipline, degree_type, total_line, winner_source),
        )
        return "insert" if cur.fetchone()[0] else "update"


# ──────────────────────────────────────────────────────────────────
#  专业 / 招生专业(录入工具用):按 UNIQUE 幂等取得 id
# ──────────────────────────────────────────────────────────────────

def find_or_create_major(conn, discipline_code, name, degree_type, category=None):
    """按 (discipline_code, name, degree_type) 幂等取 major.id。"""
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id FROM major WHERE discipline_code = %s AND name = %s AND degree_type = %s",
            (discipline_code, name, degree_type),
        )
        row = cur.fetchone()
        if row:
            return row[0]
        cur.execute(
            "INSERT INTO major (discipline_code, name, degree_type, category) "
            "VALUES (%s,%s,%s,%s) RETURNING id",
            (discipline_code, name, degree_type, category),
        )
        return cur.fetchone()[0]


def find_or_create_offering(conn, university_id, major_id, college_name,
                            direction="通用", study_mode="全日制"):
    """按 (university_id, major_id, college_name, direction) 幂等取 major_offering.id。"""
    with conn.cursor() as cur:
        cur.execute(
            "SELECT id FROM major_offering WHERE university_id=%s AND major_id=%s "
            "AND college_name=%s AND direction=%s",
            (university_id, major_id, college_name, direction),
        )
        row = cur.fetchone()
        if row:
            return row[0]
        cur.execute(
            "INSERT INTO major_offering (university_id, major_id, college_name, direction, study_mode) "
            "VALUES (%s,%s,%s,%s,%s) RETURNING id",
            (university_id, major_id, college_name, direction, study_mode),
        )
        return cur.fetchone()[0]
