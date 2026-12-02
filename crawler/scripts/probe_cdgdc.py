"""探针:验证能否过学位中心 JS 挑战,并摸清页面结构。

用法:python -m scripts.probe_cdgdc
不写库,只打印:HTTP 是否突破 412、标题、表格数量、前若干行文本。
"""
import sys
sys.path.insert(0, ".")

from yanjing.fetcher import fetch_rendered

URL = "https://www.cdgdc.edu.cn/dslxkpgjg/"

if __name__ == "__main__":
    html = fetch_rendered(URL, delay=1.0, timeout_ms=40000)
    print("=== HTML 长度:", len(html))
    low = html.lower()
    blocked = "412" in html[:200] or "precondition" in low[:500]
    print("=== 疑似仍被拦:", blocked)
    # 标题
    import re
    m = re.search(r"<title>(.*?)</title>", html, re.S)
    print("=== title:", m.group(1).strip() if m else "(无)")
    # 表格 / 链接概览
    print("=== <table> 数:", low.count("<table"))
    print("=== <a 链接数:", low.count("<a "))
    # 找含"评估"或学科代码样式的文本片段
    for kw in ["评估", "学科", "A+", "0812", "结果"]:
        idx = html.find(kw)
        print(f"=== 含 '{kw}':", idx, repr(html[idx:idx+60]) if idx >= 0 else "")
