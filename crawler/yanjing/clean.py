"""清洗与校验规则。

数据正确性优先:所有抽取值在入库前必须通过校验,
不合规的值置 NULL 或丢弃,绝不臆造、绝不填 0 污染统计。
"""
import re

# —— 学科评估合法等级(教育部第四/五轮)——
# 九档:A+ A A- B+ B B- C+ C C-。其余一律视为脏数据丢弃。
VALID_GRADES = {"A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-"}

# —— 学校名归一化:别名 → 标准名 ——
# 仅收录高置信、无歧义的映射。存疑的不映射,留待人工核验。
NAME_ALIASES = {
    "北大": "北京大学",
    "清华": "清华大学",
    "浙大": "浙江大学",
    "复旦": "复旦大学",
    "上交": "上海交通大学",
    "上海交大": "上海交通大学",
    "华科": "华中科技大学",
    "华中科大": "华中科技大学",
    "东大": "东南大学",
    "南理工": "南京理工大学",
}


def normalize_grade(raw: str):
    """归一化评估等级。非法等级返回 None(不入库)。"""
    if raw is None:
        return None
    g = raw.strip().upper().replace("＋", "+").replace("－", "-")
    g = g.replace(" ", "")
    return g if g in VALID_GRADES else None


def normalize_university_name(raw: str):
    """学校名归一化:去空白 → 别名映射。无映射则原样返回(标准全名通常已正确)。"""
    if raw is None:
        return None
    name = raw.strip()
    return NAME_ALIASES.get(name, name)


def parse_int(raw, lo: int = None, hi: int = None):
    """从文本提取整数并做范围校验。越界或无数字返回 None。"""
    if raw is None:
        return None
    m = re.search(r"-?\d+", str(raw))
    if not m:
        return None
    v = int(m.group())
    if lo is not None and v < lo:
        return None
    if hi is not None and v > hi:
        return None
    return v


def parse_score_line(raw):
    """复试/录取总分线:考研总分 0-500。越界视为脏数据。"""
    return parse_int(raw, lo=0, hi=500)


def parse_count(raw):
    """人数:非负。"""
    return parse_int(raw, lo=0, hi=100000)
