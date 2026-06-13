# 4. 爬虫系统设计

## 数据来源(按可靠性排序)

| 优先级 | 来源 | 数据 | 备注 |
|---|---|---|---|
| 1 | 研招网 yz.chsi.com.cn | 专业目录、招生计划 | 权威,但反爬强 |
| 2 | 各校研究生院/招生网官网 | 复试线、录取名单、报录比 | 分散,需逐校适配 parser |
| 3 | 教育部学位中心 | 学科评估结果 | 静态,一次性采集 |
| 4 | 第三方聚合站 | 交叉校验 | 仅校验,不作权威源 |
| 5 | 人工补充 | 兜底 | 标 `source_type=manual` |

## 爬虫架构

```
Scheduler(APScheduler/cron)
  → Spider(Scrapy: 列表页→详情页)
      ├─ 静态页: Scrapy 直接解析
      └─ JS渲染页: scrapy-playwright
  → Pipeline:
      1. 落 raw_document(存原文 + content_hash)
      2. 增量判断: hash 已存在则跳过
      3. 字段抽取(parser per site)
      4. 清洗归一化
      5. 写 staging 表 → 人工审核 → 正式表
  → 触发 RAG 服务 ingest(向量化新增数据)
```

## 增量更新策略

- 每个原始页面计算 `content_hash`,写入前比对 `raw_document`。
- hash 已存在 → 跳过(页面未变)。
- hash 不同 → 视为更新,重新抽取并标记待审核。
- 定时任务:静态数据(学科评估)一次性;动态数据(分数线)每年招生季后跑。

## 反爬策略(合规优先)

- 遵守 robots.txt,控制频率(`DOWNLOAD_DELAY=3~5s` + 随机抖动)。
- 轮换 User-Agent,必要时接代理池。
- Playwright 应对 JS 渲染/简单验证。
- 失败重试 + 断点续爬(记录已处理 URL)。
- **遇强验证码/登录墙的源直接转人工补录**,不硬刚。

## 数据清洗规则

| 规则 | 说明 |
|---|---|
| 学校名归一化 | 别名映射表 → `university.name_aliases`(北大→北京大学) |
| 数值提取 | 正则抽取 + 类型校验(分数 0-500,人数非负) |
| 报录比派生 | `applied/enrolled`,异常值(>100 或 <1)标记待审 |
| 去重 | `content_hash` + `(offering_id, year)` 唯一约束双重保障 |
| 缺失字段 | 置 NULL 而非填 0,避免污染统计 |

## 存储流程

```
raw_document (原始页面,永久保留)
    ↓ 抽取清洗
staging 表 (待审核,带 verified=false)
    ↓ 人工/规则审核
admission_data / exam_requirements 等正式表 (verified=true)
    ↓ 触发
RAG ingest (生成 document_chunk + embedding)
```

原始页面永久保留 → 清洗规则迭代后可重跑,不必重新爬。
