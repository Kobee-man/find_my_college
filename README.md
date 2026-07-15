# 研径 · 考研择校知识库

> 基于真实院校数据的考研择校平台:院校查询、分数线趋势、专业对比、**RAG 智能问答**、多源数据采集。
> 单人全栈开发 · 四服务架构(前端 / 后端 / RAG / 爬虫)· MVP 跑通、生产结构可扩展。

一个端到端的全栈项目:Next.js 前端 + Spring Boot 后端 + **本地 Ollama 驱动的 Python RAG 微服务** + Scrapy 爬虫,
四者共用一个 PostgreSQL 库。核心亮点是 **grounding 严格、带来源引用、无数据不编造的 AI 问答**,
以及**完全本地化(零外部 API 成本)的向量检索链路**。

---

## 技术栈(实际版本)

| 层 | 技术 |
|---|---|
| 前端 | Next.js 16 (App Router) + React 19 + TypeScript 5 + Tailwind CSS v4 |
| 后端 | Spring Boot 3.5 + Java 21 + Spring Data JPA + Spring Security + JWT(JJWT 0.12)|
| RAG 服务 | Python 3.12 + FastAPI + 本地 Ollama(embedding + LLM)+ pgvector 混合检索 |
| 爬虫 | Scrapy 2.11 + Playwright(JS 渲染兜底)+ 多源置信度加权仲裁 |
| 数据库 | PostgreSQL 18 + pgvector 0.8(halfvec)+ pg_trgm |
| 迁移 | Flyway(V1–V6,启动自动执行)|
| 文档 | springdoc-openapi(Swagger UI)|

---

## 架构总览

```
┌──────────────┐      ┌─────────────────┐      ┌──────────────────┐
│  Next.js 前端 │─────▶│ Spring Boot 后端 │─────▶│  PostgreSQL      │
│  :3000       │ REST │  :8080          │ JDBC │  kaoyan 库        │
│              │      │  · 院校/学科 API  │      │  · 结构化表        │
│  · SSR 页面   │      │  · JWT 鉴权      │      │  · document_chunk │
│  · AI 问答框  │◀─────│  · SSE 转发      │      │    (向量 halfvec)  │
└──────────────┘ SSE  │  · ADMIN 录入    │      └──────────────────┘
                      │  · 文档上传转发   │              ▲
                      └────────┬────────┘              │ 读写
                               │ 转发 SSE / multipart    │
                               ▼                        │
                      ┌─────────────────┐               │
                      │ Python RAG :8000│───────────────┘
                      │  · 混合检索       │      ┌──────────────┐
                      │  · grounding 问答 │─────▶│ 本地 Ollama    │
                      │  · 文档解析入库   │ HTTP │  :11434       │
                      └─────────────────┘      │ embed + LLM   │
                                               └──────────────┘
       ┌──────────────┐
       │ Scrapy 爬虫    │──── 多源采集 → 置信度仲裁 → 结构化表 ────▶ PostgreSQL
       └──────────────┘
```

- **前端**:7 个页面,SSR 取后端数据;首页 AI 问答框实时流式渲染(SSE)。
- **后端**:结构化查询 API + JWT 鉴权 + 把 `/api/chat` 的 SSE 透传到 RAG + 管理员数据/文档录入。
- **RAG 服务**:向量路(pgvector halfvec)∥ 关键词路(pg_trgm)混合检索 → RRF 融合 → grounding 流式问答;支持文档(PDF/Word/Excel)解析入库。
- **爬虫**:多源采集院校/学科/国家线数据,按来源置信度加权仲裁写入。

---

## 目录结构

```
college_application_planning/
├── frontend/   Next.js 前端(7 页面 + 共享组件 + /admin 管理页)
├── backend/    Spring Boot 后端(院校/学科/认证/问答转发/管理员录入)
├── rag/        Python RAG 微服务(检索 + 问答 + 文档入库)
├── crawler/    Scrapy 爬虫(多源采集 + 加权仲裁)
├── demo/       纯静态 HTML 原型(双击即看,无需环境)
└── docs/       设计与规划文档(架构/路线/数据库/RAG/API 契约)
```

---

## 完备环境清单

### 必需

| 组件 | 版本 | 用途 | 备注 |
|---|---|---|---|
| **Node.js** | ≥ 18.17(实测 24) | 前端 | npm 随附 |
| **JDK** | 21(实测 25 亦可) | 后端 | Maven 需 `JAVA_HOME` 指向 |
| **PostgreSQL** | 16+(实测 18) | 全模块共用库 | 需能装 `vector` / `pg_trgm` 扩展 |
| **Maven** | 无需全局装 | 构建后端 | 后端自带 `mvnw` wrapper |

### RAG 服务额外必需

| 组件 | 版本 | 用途 |
|---|---|---|
| **Python** | 3.12 | RAG + 爬虫 |
| **Ollama** | 最新 | 本地跑 embedding + LLM,无需任何云 API key |
| Ollama 模型 | `qwen3_embedding:latest`(2560 维)+ `qwen3.5:4b` | `ollama pull` 拉取 |

> **显存注意**:embedding 与 LLM 不能同时常驻显存,RAG 已用 `keep_alive:0` 串行化。
> 建议 Ollama 服务端设 `OLLAMA_MAX_LOADED_MODELS=1` 兜底。

### 各模块环境变量

| 模块 | 配置文件 | 关键项 |
|---|---|---|
| 后端 | `backend/src/main/resources/application.yml` | 数据源、`jwt.secret`(生产用 `JWT_SECRET`)、`rag.base-url`、multipart 上限 |
| RAG | `rag/.env`(从 `.env.example` 复制) | DB、Ollama 地址与模型、检索阈值 `MIN_SCORE` |
| 爬虫 | `crawler/.env`(从 `.env.example` 复制) | DB、抓取延迟 |
| 前端 | 环境变量(可选) | `NEXT_PUBLIC_API_BASE`(默认 `http://localhost:8080/api`) |

三处 DB 配置须一致(默认 `localhost:5432/kaoyan`,用户 `postgres`,密码 `123456` —— 按本地改)。

---

## 快速启动

### 1. 数据库

```sql
CREATE DATABASE kaoyan WITH ENCODING 'UTF8';
\c kaoyan
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

### 2. 后端(:8080)

```bash
cd backend
./mvnw spring-boot:run           # Windows: mvnw.cmd spring-boot:run
```

首次启动:下载依赖 → Flyway 自动建表(V1–V6)+ 灌示例数据 → 监听 `:8080`。
Swagger:http://localhost:8080/swagger-ui.html

### 3. 前端(:3000)

```bash
cd frontend
npm install                      # 首次
npm run dev
```

访问 http://localhost:3000。

### 4. RAG 服务(:8000,启用 AI 问答)

```bash
# 前置:Ollama 运行中,已 pull qwen3_embedding 与 qwen3.5:4b
cd rag
cp .env.example .env             # 确认 DB / 模型名
python -m venv .venv && ./.venv/Scripts/activate   # Windows Git Bash
pip install -r requirements.txt
python -m uvicorn app.main:app --port 8000
```

- 健康检查:`curl http://localhost:8000/health` → `{"ollama":true,"db":true,"chunks":...}`
- 首次灌库:`POST /ingest {"rebuild":true}`(把结构化表模板化后向量化,约 3600 chunk)

### 5. 爬虫(可选,采集真实数据)

```bash
cd crawler
cp .env.example .env
python -m venv .venv && ./.venv/Scripts/activate
pip install -r requirements.txt
playwright install chromium      # JS 渲染兜底
python -m scripts.crawl_yz_schools    # 各脚本独立运行,详见 crawler/README.md
```

---

## 页面一览(前端)

| 路由 | 页面 | 数据来源 |
|---|---|---|
| `/` | 首页:Hero + 院校速览 + **AI 流式问答** | 后端列表 + `/api/chat`(SSE)|
| `/search` | 院校库:筛选侧栏 + 列表 | 后端列表 |
| `/major-search` | 按专业搜学校(第四轮学科评估排序)| 后端学科查询 |
| `/university/[id]` | 学校详情:趋势图 + 专业表 + 学科评估 | 后端详情/录取/评估 |
| `/login` | 登录 / 注册 | 后端 JWT |
| `/profile` | 个人中心 | 后端 `/me` |
| `/admin` | **管理员:录取数据录入 + 文档入库**(仅 ADMIN 可见)| 后端 ADMIN 接口 |

---

## 接口一览(后端)

完整契约见 `docs/09-api-contract.md`。响应统一信封 `{ code, message, data }`,`code=0` 为成功。

### 院校 / 学科(公开)
```
GET  /api/universities?q=&region=&tag=&page=&size=   列表 / 搜索
GET  /api/universities/{id}                          详情
GET  /api/universities/{id}/admissions               趋势 + 招生专业表
GET  /api/universities/{id}/assessment               学科评估
GET  /api/disciplines/search?name=&tag=              按专业反查学校
GET  /api/national-lines?discipline=&year=           国家线
```

### 认证
```
POST /api/auth/register    注册            公开
POST /api/auth/login       登录,返回 JWT    公开
GET  /api/auth/me          当前用户         需 Bearer token
```

### AI 问答(SSE 透传到 RAG)
```
POST /api/chat             流式问答        公开(联调阶段)
```

### 管理员(需 ADMIN 角色)
```
POST /api/admin/admissions   录入/更新录取数据(录入即 verified)
POST /api/admin/documents    上传 PDF/Word/Excel 入 RAG 知识库
```

---

## RAG 问答:反幻觉设计

这是本项目的核心。问答链路:**前端 → 后端 `/api/chat` → RAG `/chat` → Ollama**,全程 SSE 流式。

1. **混合检索**:向量路(pgvector halfvec 余弦)∥ 关键词路(pg_trgm 字符相似),RRF 倒数排名融合。
2. **置信度阈值**:向量最高余弦 < `MIN_SCORE`(0.55,实测校准)→ **不调 LLM**,直接回"暂无该数据",从源头杜绝编造。
3. **grounding prompt**:只允许基于检索资料回答,数值须标年份与来源。
4. **citations**:每条答案附来源 chunk,前端可溯源。

> 验证示例:问"北大计算机 2024 复试线"→ 正确答"360 分"带引用;问"哈佛考研分数线"(库外)→ "暂无该数据",不编造。

---

## 认证用法(JWT)

1. **注册** `POST /api/auth/register`,体 `{username, email?, password, nickname?}`,密码 ≥ 8 位。
2. **登录** `POST /api/auth/login`,体 `{account, password, remember}`,`account` 支持用户名或邮箱,返回 token。
3. **受保护接口**:请求头 `Authorization: Bearer <token>`。
4. **管理员**:角色为 `ADMIN` 才能调 `/api/admin/**`(URL 级 + 方法级 `@PreAuthorize` 双重鉴权)。
   提权:`UPDATE app_user SET role='ADMIN' WHERE username='...';`

前端封装在 `frontend/src/lib/auth.ts`。密码 BCrypt 哈希存储,绝不存明文。JWT 密钥生产经 `JWT_SECRET` 注入。

---

## 数据说明

- Flyway 预置演示院校及其录取数据(**演示数据,非真实分数线**)。
- 真实数据两条录入路径:
  - **爬虫**:多源采集 → 按来源置信度加权仲裁 → 结构化表(见 `crawler/README.md`)。
  - **管理员**:`/admin` 页在线录入(录入即 `verified=TRUE` 直接展示),或离线 CSV 脚本 `scripts.import_admissions`。

---

## 常见问题

**端口占用(8080 / 3000 / 8000)**
```bash
netstat -ano | grep ":8080.*LISTENING"   # 找 PID
taskkill //PID <PID> //F                  # Windows
```

**RAG `/health` 返回 `ollama:false`** — Ollama 未启动或模型没 pull。`ollama list` 确认两模型在。

**问答一直回"暂无数据"** — 库未灌 chunk(先 `POST /ingest {"rebuild":true}`),或 `MIN_SCORE` 过高。

**后端 Flyway 校验失败** — 手改过库表。开发期可 `DROP DATABASE kaoyan;` 重建。

**curl 测中文乱码 / 400** — Windows 终端用 GBK 发中文。把 JSON 存 UTF-8 文件用 `--data-binary @file.json`,或用 Python `http.client` 发请求。

---

## 文档

设计与规划文档在 `docs/`(架构、路线、数据库、RAG、API 契约、人工录入指南)。
`docs/README.md` 是入口,`docs/09-api-contract.md` 是前后端接口契约。
