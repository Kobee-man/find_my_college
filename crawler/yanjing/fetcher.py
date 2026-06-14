"""Playwright 抓取器。

学位中心 cdgdc.edu.cn 用加速乐 JS 挑战(裸请求返回 412 + 动态 Cookie),
必须用真实浏览器执行 JS 后才能拿到内容。合规优先:控频 + 真实 UA。
"""
import random
import time

from playwright.sync_api import sync_playwright

UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
)


def fetch_rendered(url: str, delay: float = 4.0, wait_selector: str = None,
                   timeout_ms: int = 30000) -> str:
    """渲染并返回页面 HTML。

    delay: 进站前的礼貌延迟(秒)+ 随机抖动,降低被封风险。
    wait_selector: 若提供,等待该选择器出现(确保数据加载完)。
    返回 JS 挑战通过后的完整 DOM。
    """
    time.sleep(delay + random.uniform(0, 2))
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(user_agent=UA, locale="zh-CN")
        page = ctx.new_page()
        page.goto(url, wait_until="networkidle", timeout=timeout_ms)
        # 加速乐挑战:首跳 412 后浏览器自动重放,networkidle 后已落在真实页
        if wait_selector:
            try:
                page.wait_for_selector(wait_selector, timeout=timeout_ms)
            except Exception:
                pass  # 选择器没等到也返回当前 DOM,交给 parser 判空
        html = page.content()
        browser.close()
        return html
