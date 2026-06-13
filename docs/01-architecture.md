# 1. 总体架构设计

```
┌─────────────────────────────────────────────────────────────┐
│                        前端 (Next.js)                         │
│   首页 | 搜索页 | 学校详情 | 专业对比 | 对话问答 | 推荐         │
│   SSR(SEO) + CSR + SSE(流式对话) + TanStack Query             │
└───────────────────────────┬─────────────────────────────────┘
                            │ REST / SSE (JSON over HTTPS)
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                  后端业务网关 (Spring Boot 3)                  │
│  AuthN/AuthZ(JWT) | 结构化数据API | 用户系统 | 日志 | 限流     │
│  数据管理(CRUD) | 推荐编排 | 转发RAG请求(WebClient)            │
└──────┬───────────────────────────────────────┬──────────────┘
       │ JPA                                    │ REST/SSE
       ▼                                        ▼
┌──────────────────────┐          ┌──────────────────────────────┐
│  PostgreSQL 16        │          │  RAG 服务 (FastAPI+LangChain)  │
│  + pgvector           │◄─────────│  embed | chunk | retrieve      │
│  + tsvector(全文)     │  asyncpg │  hybrid search | rerank        │
│  结构化表 + 向量表     │          │  prompt编排 | LLM调用 | 流式     │
└──────────▲───────────┘          └────────────┬──────────────────┘
           │                                    │ API
           │ 写入                                ▼
┌──────────┴───────────┐              ┌──────────────────┐
│  爬虫/ETL (Scrapy +    │              │  LLM Provider     │
│  Playwright)          │              │  (Claude/通义/     │
│  crawl→clean→stage    │              │   DeepSeek等)     │
└──────────────────────┘              └──────────────────┘
```

## 模块职责切分

| 层 | 技术 | 职责 |
|---|---|---|
| 前端 | Next.js(App Router)+TS+Tailwind+shadcn/ui | 页面渲染、SEO、对话流式 UI、状态管理 |
| 业务网关 | Spring Boot 3 + Java 21 | 鉴权、结构化数据 CRUD、用户系统、推荐编排、RAG 请求转发、限流审计 |
| RAG 服务 | Python FastAPI + LangChain | 向量化、检索、混合排序、rerank、prompt、LLM 调用、grounding |
| 存储 | PostgreSQL + pgvector | 结构化数据 + 向量索引 + 全文索引 |
| 数据采集 | Scrapy + Playwright | 抓取、清洗、入 staging 表、触发 embedding |

## 核心数据流(全链路)

```
crawl(原始HTML/JSON)
  → clean(字段抽取/归一化/去重)
  → stage(写 raw_document + 结构化表 admission_data 等)
  → chunk(按 学校/专业/年份 切分)
  → embed(Python RAG 服务批量向量化)
  → store(写 document_chunk.embedding pgvector)
  → retrieve(hybrid: BM25/tsvector + 向量)
  → rerank(可选 cross-encoder)
  → generate(LLM + grounding prompt + 引用来源)
```

## 双链路设计(关键)

结构化查询(分数线、报录比)和 RAG 问答是**两条独立链路**:

- **精确数值查询** → 走 SQL(某校某专业分数线、报录比)
- **模糊/对话查询** → 走 RAG(LLM + 向量检索)

前端根据场景路由。这是避免幻觉的第一道防线 —— **能查表的绝不让 LLM 编**。
