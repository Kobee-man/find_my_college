# 研径爬虫工程

采集考研择校真实数据,写入后端同一个 PostgreSQL(`kaoyan` 库)。
**数据正确性优先**:权威源为主,第三方仅作交叉校验,不作权威值。

## 数据源优先级(见 `docs/04-crawler.md`)

| 优先级 | 来源 | 数据 | 反爬 |
|---|---|---|---|
| 1 | 研招网 yz.chsi.com.cn | 专业目录、招生计划 | 强(转人工) |
| 2 | 各校研究生院官网 | 复试线、报录比 | 中(逐校 parser) |
| 3 | 教育部学位中心 cdgdc | 学科评估结果 | JS 挑战(Playwright) |
| 4 | 第三方聚合站 | **仅交叉校验** | 弱 |
| 5 | 人工补充 | 兜底 manual | — |

## 当前进度

**第一批:研招网官方院校库** —— 权威一手源(`/wap/sch/search`),裸 HTTP 即可,
全国 939 所硕士招生单位全量入库(`university`:code/校名/省市/地区/自划线)。

**第二批:静态权威标签(985 / 211 / 双一流)** —— 均来自教育部官方源:
- 双一流 147 所:第二轮名单官方 PDF
- 985 工程 39 所:教育部《"985工程"学校名单》
- 211 工程 114 所:教育部《"211工程"学校名单》(2005,官方 112 项,
  中国石油/地质大学各拆北京+华东/武汉校区 → 114)

按校名精确匹配打 `level_tags`,含更名映射(国防科学技术大学→国防科技大学、
第二/四军医大学→海军/空军军医大学、上海体育学院→上海体育大学)与校区拆分。
一致性校验:985 ⊂ 211 ⊂ 双一流,0 例外。

学位中心 cdgdc.edu.cn(学科评估)对裸请求与 headless Playwright 均返回 `412`
(加速乐 JS 挑战,headless 被识别),按设计文档"遇强验证转人工",暂缓程序化采集。

**第三批:多源录取数据 + 置信度加权仲裁** —— 历年分数线/录取人数/报录比。
不同源置信度不同(官网>机构>论坛),冲突时按权重决出最终值。

- 候选表 `admission_candidate`(V3 迁移):offering×year×source 多行,保留每源原始值,
  支持事后改权重重算。
- **权重配置:`yanjing/source_weights.py`(★高标识度标注,改这里即调比重)**:
  official 0.90 / agency 0.70 / forum 0.50 / manual 0.80。
- 仲裁 `yanjing/arbitrate.py`:逐字段 winner-takes-all by weight(取最高权重源的真实值,
  **不做加权平均**以免臆造谁都没报过的数);同权重→多数表决→取最新。
- 写正式表 `admission_data`(verified=FALSE),**保护已 verified=TRUE 的种子/人工行不被覆盖**。
- 本批先搭通框架(演示源 `【演示】*` 验证管线),真实官网/机构 parser 后续在
  `crawl_admissions.py` 的 `SOURCE_ADAPTERS` 注册即可,管线/仲裁/权重无需改动。

**第四批:考研国家线(多源交叉仲裁)** —— 按学科门类的总分基准线,
维度 (年份, 学科门类, 学位类型),独立建表(V4),复用置信度权重 + 仲裁逻辑。

- 正式表 `national_score_line` + 候选表 `national_line_candidate`(V4 迁移)。
- 首批源:新东方在线(机构 agency, w=0.7),HTML 表格解析,28 门类 × 学硕/专硕 × 3 年。
  所采数字疑似平滑示例值,一律 `verified=FALSE`,**待官方源(研招网PDF/教育部)交叉校验**。
- 采集器 `crawl_national_line.py` 的 `SOURCE_ADAPTERS` 可加官方源,接入后仲裁自动按权重决出。
- 已验证:模拟官方源(w=0.9)与机构源(w=0.7)冲突 → 仲裁取官方值,证明交叉校验生效。
- **2024 已确认**:接入教育部 2024 国家线(official, w=0.9,多源交叉核对),仲裁修正了
  新东方的错误值(如工学 300→269、经济学 355→338)。2022-2023 仍为机构值,待补官方源。

**第五批:学科评估(第四轮)+ 按专业搜学校** —— 支撑"某专业哪些学校强"反查。

- 数据源(权威):教育部《全国高校学科评估结果》官方 PDF(2017 第四轮,113 页全学科)。
- 解析:pdfplumber **按列裁切**(每页左右双列)+ 标题全宽提取(避免"…与技术"截断)+
  等级承上逻辑。学校代码精确匹配 `university.code`。
- 落地 `discipline_assessment`(复用 V1 表):网站减负后库内即全部双一流,
  **保留全部双一流**(985⊂211⊂双一流),覆盖 985/双一流院校缺失的一级学科评估。
  库中无代码的过滤,等级白名单校验。
- 修正:种子北大计算机评估由演示值 A 更新为官方 A+(以 PDF 权威值为准)。
- 后端 `GET /api/disciplines/search?name=&tag=211` 按评估等级降序反查;
  `GET /api/disciplines` 学科名列表。前端 `/major-search` 页支持专业联想搜索。

**第六批:复试线/报录比录入工具 + 国家线兜底展示** —— 让网站"完整可用"。

- 录取数据普遍被反爬、且逐校逐专业逐年细节无法凭记忆准确给出 → 做**人工录入通道**:
  `data/admissions_seed.csv` 模板 + `scripts/import_admissions.py`(经多源仲裁链路,
  source=official,产出标 verified=FALSE 待人工终审,保护已核验行)。
  已录入示范:清华计算机 2022 复试线 325(研招网/多源核实)。
- 国家线兜底:后端 `GET /api/national-lines?discipline=&year=`;前端详情页对无真实校线的
  专业展示"工学国家线参考卡"(**仅展示已官方确认的 2024,明确标注'国家线'**,
  说明国家线≠校线、院校线通常更高),2022-2023 机构待核验值不混展。
- 前端打磨:详情页趋势/专业表空态、enroll 等空字段统一显示"—",去除虚假文案。

**第七批:网站减负 —— 仅保留双一流** —— 本站定位「双一流择校」,研招网全量入库的
约 939 所中,非双一流约 790 所拖慢查询、稀释体验。

- `scripts/prune_non_shuangyiliu.py`:按 `level_tags` 与 {985,211,双一流} 有交集即保留,
  **物理删除**其余院校及其关联数据(user_favorite / discipline_assessment /
  offering 及其 admission_data·admission_candidate·exam_requirements)。
  外键无 CASCADE,按依赖顺序 child→parent 删除;事务化,`--dry` 先对账。**不可逆**,建议先备份。
- 减负后 `crawl_discipline_eval.py` 过滤放宽为「保留全部双一流」(原仅 211),
  补齐纯 985/双一流(非 211)院校的一级学科评估;前端 `/major-search` 文案同步为「双一流院校」。
- 分数线源:`crawl_admissions.py` 新增研招网官方源适配器骨架(思路挪用 MIT 项目
  `Hthing/yzw` 的 scrapy 研招网专业目录解析),按现有 `(offering,year,values)` 契约接入
  既有仲裁链路,**需本地联网填充实抓**(研招网反爬强,当前环境受限)。

## 脚本

```bash
python -m scripts.crawl_yz_schools          # 全量采集院校库(支持 --limit N 冒烟)
python -m scripts.tag_levels --dry           # 985/211/双一流 标签对账(不写库)
python -m scripts.tag_levels                 # 打标签(幂等,可重复执行)
python -m scripts.tag_levels --only 985      # 只处理某一项
python -m scripts.crawl_admissions --dry     # 多源采集+仲裁(只打印)
python -m scripts.crawl_admissions           # 写库(候选→加权仲裁→正式表)
python -m scripts.crawl_admissions --purge-demo  # 清除演示源数据
python -m scripts.crawl_national_line --dry  # 国家线解析(只打印)
python -m scripts.crawl_national_line        # 国家线采集+仲裁入库
python -m scripts.import_admissions --dry    # 录取数据(复试线/报录比)CSV 录入预览
python -m scripts.import_admissions          # 按 data/admissions_seed.csv 录入
python -m scripts.prune_non_shuangyiliu --dry # 减负对账(只打印待删行数,不写库)
python -m scripts.prune_non_shuangyiliu       # 实删非双一流院校(不可逆,先 --dry)
```

## 落地流程(对齐设计文档)

```
抓取 → raw_document(存原文 + content_hash,永久保留)
     → 增量判断(hash 已存在则跳过)
     → parser 抽取 + 清洗校验
     → 写正式表 verified=FALSE(暂存,待人工核验)
     → 人工核验后置 verified=TRUE
```

## 环境

```bash
cd crawler
python -m venv .venv && source .venv/Scripts/activate   # Windows Git Bash
pip install -r requirements.txt
playwright install chromium
cp .env.example .env        # 按本地数据库改连接
```

## 数据库连接

默认与后端一致:`localhost:5432/kaoyan`,用户 `postgres`。
连接配置走 `.env`(不入库),勿硬编码密码。
