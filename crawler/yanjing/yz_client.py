"""研招网(yz.chsi.com.cn)wap 端官方 API 客户端。

权威一手来源:全国硕士招生单位库。裸 HTTP 即可,无需浏览器。
合规优先:移动端 UA + 控频,逐页遍历。
"""
import json
import random
import time
import urllib.parse
import urllib.request

BASE = "https://yz.chsi.com.cn"
SCH_SEARCH = BASE + "/wap/sch/search"

UA = (
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_0 like Mac OS X) "
    "AppleWebKit/605.1 (KHTML, like Gecko) Mobile Safari/604.1"
)
PAGE_SIZE = 20  # 服务端固定每页 20 条


def _post(url: str, form: dict, timeout: int = 20) -> str:
    data = urllib.parse.urlencode(form).encode()
    req = urllib.request.Request(
        url, data=data,
        headers={
            "User-Agent": UA,
            "X-Requested-With": "XMLHttpRequest",
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "Referer": BASE + "/wap/sch/",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8")


def fetch_school_page(start: int):
    """取院校库一页。返回 (raw_json_text, msg_dict)。

    raw_json_text 用于落 raw_document(原文留存),msg_dict 供抽取。
    """
    raw = _post(SCH_SEARCH, {
        "start": start, "yxls": "", "ssdm": "", "ylgx": "", "yjsy": "", "zhx": "",
    })
    return raw, json.loads(raw)["msg"]


def iter_all_schools(delay: float = 4.0, max_pages: int = 60):
    """逐页遍历全部招生单位。

    yield (start, raw_json_text, list_of_school_dicts)。
    list 为空即到尾;max_pages 为安全上限,防失控。
    """
    start = 0
    pages = 0
    while pages < max_pages:
        raw, msg = fetch_school_page(start)
        lst = msg.get("list", [])
        if not lst:
            break
        yield start, raw, lst
        start += PAGE_SIZE
        pages += 1
        time.sleep(delay + random.uniform(0, 2))  # 礼貌延迟 + 抖动
