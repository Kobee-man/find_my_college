# 考研择校 RAG 知识库网站 — 项目规划文档

> 单人开发 · MVP 先跑通 · 生产结构可扩展

## 关键技术决策

**RAG 服务用 Python FastAPI 独立微服务,不塞进 Spring Boot。**
原因:Java 的 LangChain4j 能用,但 embedding/rerank/chunking 生态远不如 Python。
生产结构上把 RAG 拆成独立服务(Spring Boot 当业务网关 → 调 Python RAG 服务)更清晰、好扩展、好独立部署。
若想极致简化成单语言,可用 LangChain4j 替代(文档中已标注差异点)。

## 文档索引

| 文档 | 内容 |
|---|---|
| [01-architecture.md](./01-architecture.md) | 总体架构设计 + 全链路数据流 |
| [02-roadmap.md](./02-roadmap.md) | 8 阶段开发顺序 + 三层推进路线 |
| [03-database.md](./03-database.md) | PostgreSQL + pgvector 表结构 |
| [04-crawler.md](./04-crawler.md) | 爬虫系统设计 |
| [05-rag.md](./05-rag.md) | RAG 系统设计(重点) |
| [06-frontend.md](./06-frontend.md) | 前端设计(优先做) |
| [07-backend-api.md](./07-backend-api.md) | Spring Boot API 设计 |
| [08-deployment.md](./08-deployment.md) | 部署方案 |
| [09-api-contract.md](./09-api-contract.md) | **API 契约(前端冻结版)** — 后端开发对齐基准 |
| [10-manual-import.md](./10-manual-import.md) | **人工录入指南** — 复试线/报录比 CSV 录入流程 |
| [11-tooling.md](./11-tooling.md) | **采集工具与方法总结** — 反爬应对/PDF解析/多源仲裁实战 |

## 三层推进路线

| Phase | 内容 | 对应阶段 | 产出 |
|---|---|---|---|
| **Phase 1**(最关键) | 前端 + mock API + 信息结构 | 阶段 1 | 可交互前端 + 冻结的 API 契约 + DB schema 草案 |
| **Phase 2** | Spring Boot + PostgreSQL + 爬虫 | 阶段 2-3 | 真实数据入库 + 结构化查询 API 跑通 |
| **Phase 3** | RAG + LangChain + 向量检索 + 推荐 | 阶段 4-8 | 对话问答 + 推荐 + 部署上线 |

每个 Phase 结束都是一个可演示的完整切片,不是半成品。

## 技术栈总览

- **前端**: Next.js 14 (App Router) + TypeScript + TailwindCSS + shadcn/ui + TanStack Query + MSW
- **业务网关**: Spring Boot 3 + Java 21 + Spring Data JPA + Flyway
- **RAG 服务**: Python FastAPI + LangChain + sentence-transformers (bge)
- **数据库**: PostgreSQL 16 + pgvector + pg_trgm
- **爬虫**: Scrapy + scrapy-playwright
- **缓存/部署**: Redis + Docker Compose + Nginx
