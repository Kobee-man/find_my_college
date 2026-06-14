# 11. 数据采集工具与方法总结

> 本文沉淀本项目数据采集过程中**实测有效**的工具、技巧与踩过的坑,
> 供后续扩展数据源时复用。所有结论来自真实操作,非泛泛而谈。

## 一、数据源探查

### 1. 先探可达性 + robots.txt(合规前提)

抓任何站之前,先确认能访问 + 是否被 robots 禁止:

```python
import urllib.request
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0 Safari/537.36"
def probe(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    return urllib.request.urlopen(req, timeout=12).status

# robots:host + "/robots.txt"
```

**实测结论**:
- 小木虫 `muchong.com` robots **禁止**抓帖子页(`/bbs/viewthread.php*`)→ 不抓。
- 研招网无 robots.txt;中国教育在线、gk100、考研帮基本允许内容页。

### 2. 用 WebSearch 定位确切数据页 URL

不要猜 URL。先搜到官方/权威页的确切地址,再抓。例:
- 搜"教育部 第二轮双一流 名单 PDF" → 拿到 gov.cn/moe.gov.cn 官方 PDF 链接。
- 搜"研招网 历年复试分数线" → 定位 `yz.chsi.com.cn/kyzx/...` 页。

### 3. 区分"链接聚合页"与"数据页"

很多 shtml 汇总页只是导航,真实数据在子页/PDF/图片里。
判断:`html.count("<table")` 和分数样本数。0 表格往往意味着数据被图片化。

## 二、反爬应对(按强度递增)

| 反爬手段 | 应对 | 实测案例 |
|---|---|---|
| 无 | 裸 `urllib` + 移动端 UA | 研招网 wap 院校库 API ✅ |
| JS 渲染(SPA) | 抓 XHR/JSON 接口,绕过 UI | 研招网 `/wap/sch/search` POST ✅ |
| 加速乐 JS 挑战(412) | Playwright headful;headless 易被识别 | 学位中心 cdgdc ❌ headless 仍 412 |
| 深层多级表单(Vant 弹层) | 成本高,Playwright 逐级点击 | 研招网专业目录,放弃规模化 |
| 图片化数据 | 无法解析 → 转人工/换源 | 机构站国家线表是图片 |
| 验证码/登录墙 | 不硬刚,转人工录入 | — |

**核心经验**:能拿 JSON API 就别渲染页面;遇强验证(412/验证码)**转人工而非硬刚**。

### 抓 SPA 的 JSON 接口(最高效)

用 Playwright 监听网络响应,找出真实数据 API,之后直接裸 HTTP 调用:

```python
from playwright.sync_api import sync_playwright
urls = []
with sync_playwright() as p:
    b = p.chromium.launch(headless=True)
    pg = b.new_context(user_agent=UA).new_page()
    pg.on("response", lambda r: urls.append(r.url)
          if "json" in r.headers.get("content-type", "") else None)
    pg.goto(url, wait_until="domcontentloaded", timeout=40000)  # 不用 networkidle
    pg.wait_for_timeout(6000)
```

**坑**:SPA 常有长轮询,`wait_until="networkidle"` 会超时 → 用 `domcontentloaded` + 固定等待。

找到 API 后裸调(研招网院校库实例):

```python
import urllib.parse
data = urllib.parse.urlencode({"start": 0}).encode()
req = urllib.request.Request("https://yz.chsi.com.cn/wap/sch/search", data=data,
    headers={"User-Agent": UA, "X-Requested-With": "XMLHttpRequest",
             "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
             "Referer": "https://yz.chsi.com.cn/wap/sch/"})
# start 是偏移量,每页 20 条,翻页 start += 20 直到空列表
```

## 三、PDF 解析(官方权威数据常见格式)

教育部学科评估、双一流名单等权威数据都是 PDF。用 **pdfplumber**。

### 双列布局陷阱(重要)

学科评估 PDF 每页是**左右双列**,直接 `extract_text()` 会把左右列混行。
解决:**按 x 坐标裁切分列**:

```python
import pdfplumber
with pdfplumber.open(path) as pdf:
    for pg in pdf.pages:
        w, h = pg.width, pg.height
        left = pg.crop((0, 0, w/2, h)).extract_text() or ""
        right = pg.crop((w/2, 0, w, h)).extract_text() or ""
        # 左右各自顺序正确,分别解析
```

### 标题截断陷阱

跨整页的标题(如"一级学科代码及名称:0812 计算机科学与技术")用**全宽**提取,
否则按半页裁切会把"…与技术"截掉,导致学科名变成"计算机科学"。
→ 标题用 `pg.extract_text()`(全宽),学校列表才按列裁切。

### 等级"承上"逻辑

评估表里 A+ 行带等级,其后同等级的行不再重复等级 → 解析时记住"当前等级"沿用。

## 四、中文编码

教育部老页面多为 GB 编码,新页面 UTF-8。统一探测:

```python
raw = urllib.request.urlopen(req, timeout=20).read()
for enc in ("utf-8", "gb18030", "gbk"):
    try: return raw.decode(enc)
    except UnicodeDecodeError: continue
return raw.decode("utf-8", "replace")
```

**Windows 终端坑**:Git Bash 默认 GBK,打印中文乱码。脚本里强制 UTF-8 输出:
```python
import sys, io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding="utf-8")
```
curl 测中文参数会乱码 → 用 Python `urllib` + `urllib.parse.urlencode` 发请求。

## 五、多源置信度加权仲裁

不同源数据冲突时按**置信度权重**决出,而非简单覆盖或平均。

- 权重配置:`crawler/yanjing/source_weights.py`(official 0.9 / agency 0.7 / forum 0.5)。
- 仲裁:`crawler/yanjing/arbitrate.py` —— **winner-takes-all by weight**,
  取最高权重源的真实值,**不做加权平均**(避免产出"352.3"这种谁都没报过的数)。
- 候选表(`admission_candidate`/`national_line_candidate`)保留每源原始值,
  改权重后可**重算**,不必重爬。

**实战价值**:新东方国家线是编造的平滑值(每年+5),接入教育部官方源(w=0.9)后,
仲裁自动用官方值修正机构错误值(工学 300→269)。多源交叉就是这么纠错的。

## 六、数据正确性铁律(贯穿全程)

1. **原文留存**:抓来的页面先落 `raw_document`(content_hash 去重),清洗规则可迭代重跑。
2. **校验后入库**:数值范围校验(分数 0-500、人数非负),非法值置 NULL,**不臆造、不填 0**。
3. **精确匹配**:学校用 `code`/学科用全名精确匹配,更名/拆分显式映射
   (国防科学技术大学→国防科技大学、中国石油大学→北京+华东两校区)。
4. **保护已核验**:`verified=TRUE` 的人工/种子数据,程序绝不自动覆盖。
5. **不确定不录**:逐校逐专业逐年的细节无法凭记忆给准 → 宁缺毋滥,转人工核实录入。
6. **诚实展示**:无数据走空态/兜底;国家线兜底必须标"国家线",不冒充校线。

## 七、依赖清单

见 `crawler/requirements.txt`:
- `playwright`(JS 渲染/抓 API)、`pdfplumber`(PDF 解析)、`psycopg2-binary`(写库)、
  `python-dotenv`(连接配置)、`lxml`(HTML 解析)。

## 八、各数据源采集方式速查

| 数据 | 源 | 方式 | 状态 |
|---|---|---|---|
| 院校库 939 所 | 研招网 wap API | 裸 HTTP POST | ✅ |
| 985/211/双一流 | 教育部官方 PDF/页 | urllib + 解析 | ✅ |
| 学科评估(第四轮) | 教育部 PDF | pdfplumber 按列裁切 | ✅ |
| 国家线 | 新东方(机构)+教育部(官方核实) | HTML 表格 + 多源仲裁 | ✅ 2024 已确认 |
| 复试线/报录比 | 人工录入 | CSV(见 [10-manual-import](10-manual-import.md)) | ✅ 通道就绪 |
| 专业招生目录 | 研招网专业目录 | 深层 SPA | ⏳ 后续 |
