# RAG 服务 · 交接文档

> 时间:2026-07-15 · 分支:`feat/crawler-and-major-search` · 状态:**链路已端到端验证通过**
>
> 更新(2026-07-15):V5 已迁移(Flyway=5)、3626 chunk 已入库、Ollama 双模型在线。
> `/health` `/search` `/chat` 全通;反幻觉验证通过(「哈佛大学考研分数线」→「暂无该数据」不编造)。
> 前台 curl 抓流式偶发 0 字节是 shell 重定向假象,服务本身返回正常。
> 剩余为收尾项(见文末「下一步 4」):后端 SSE 转发 + docs/05-rag.md。

---

> 原始时间:2026-07-09 · 状态:代码写完,卡在 V5 迁移未执行

## 目标(本次任务)

用**本地 Ollama** 同时做 embedding 和 LLM,搭一个独立 Python RAG 微服务(`rag/`),
与后端/爬虫共用 `kaoyan` 库,实现:结构化数据模板化 → 向量化入库 → 混合检索 → grounding 流式问答。

## 关键事实(已实测,别再查)

| 项 | 值 | 说明 |
|---|---|---|
| Ollama embedding | `qwen3_embedding:latest` → **2560 维** | 非文档假设的 1024 |
| Ollama LLM | `qwen3.5:4b` | 走 `/api/chat` 流式 |
| pgvector | **0.8.2**,已装 | 支持 `halfvec` |
| 2560 维索引约束 | 普通 `vector` 的 HNSW 上限 2000 维 | **必须用 `halfvec(2560)`** 才能建 HNSW |
| 中文全文 | 库里**没装 zhparser** | 用 `pg_trgm`(已装)的 `word_similarity` 替代 tsvector |
| 数据量 | admission 18 / assessment 2669 / university 939 行 | 全量约 3600 chunk |
| Ollama API | `http://localhost:11434` | `/api/embed` 收 `input` 数组;`/api/chat` NDJSON 流 |

## 已完成

### 1. 数据库迁移(已写,**未执行**)
`backend/src/main/resources/db/migration/V5__vector_store.sql`
- `CREATE EXTENSION vector`
- `document_chunk` 表:`embedding halfvec(2560)` + `content_hash`(增量)+ `UNIQUE(source_table, source_id)`
- 索引:HNSW(`halfvec_cosine_ops`)+ GIN(`gin_trgm_ops`)+ 元数据 `(university_id, year)`

### 2. RAG 服务代码(全部写完)`rag/app/`
| 文件 | 职责 |
|---|---|
| `config.py` | 环境变量集中;`EMBED_DIM=2560`、`MIN_SCORE=0.30` 等阈值 |
| `db.py` | psycopg2 连接池(`get_conn()` 上下文管理器,自动提交/回滚) |
| `ollama.py` | `embed(texts)` 批量 / `chat_stream(messages)` 流式 / `health()` |
| `ingest.py` | 三类模板 SQL(admission/assessment/university)→ 中文句子 → 按 `content_hash` 增量 upsert |
| `retrieve.py` | 向量路 ∥ trgm 路各取 `CANDIDATE_K`,RRF(k=60)融合取 `TOP_K`;返回 `(hits, best_cosine)` |
| `prompt.py` | grounding 系统提示 + 资料拼装;`NO_DATA` 兜底话术 |
| `main.py` | FastAPI:`/health` `/ingest` `/search` `/chat`(SSE);`best_cosine < MIN_SCORE` → 不调 LLM 直接回"暂无数据" |
| `schemas.py` | pydantic 请求/响应模型 |

### 3. 环境(已就位)
- `rag/.venv` 已建,`requirements.txt` 依赖装好(fastapi/uvicorn/httpx/psycopg2/pydantic/dotenv)已验证 import 通过。
- `rag/.env.example` 已写(**注意:还没 copy 成 `.env`**)。

## ⚠️ 当前卡点

**V5 迁移没跑起来 → `document_chunk` 表不存在 → 整条链路无法验证。**

- Flyway 仍停在 V4(`SELECT max(version)` = 4)。
- 迁移只写了 core 依赖(`flyway-core`),**没有 flyway maven 插件**,只能靠 Spring 启动时自动执行。
- 试图启动后端触发迁移,两条路都失败:
  1. `./mvnw spring-boot:run` → `ClassNotFoundException: org.codehaus.plexus.classworlds.launcher.Launcher`
  2. 系统 `mvn`(`/d/maven/apache-maven-3.9.16`)→ 同样的 classworlds 错误
- 根因未定:像是 Maven 自身 classpath / 环境变量问题(疑似 `MAVEN_HOME`/`M2_HOME` 或 Java 25 与该 Maven 不兼容),**不是** RAG 代码问题。

## 下一步(按优先级)

1. **让 V5 迁移落地**(三选一):
   - **(推荐)修好 Maven 启动**:用 VSCode 自带 JRE 21 试
     `JAVA_HOME='/c/Users/32536/.vscode/extensions/redhat.java-1.55.0-win32-x64/jre/21.0.11-win32-x86_64' mvn -DskipTests spring-boot:run`
     (系统默认 java 是 25,可能是它导致 classworlds 报错)。启动后 Flyway 自动建表,校验和自然一致。
   - 或在 IDE(IntelliJ/VSCode)里直接 Run `BackendApplication`,让 Spring 跑迁移。
   - 或手动 `psql -f V5__vector_store.sql` 建表,**但要同时**按 Flyway CRC32 算法补一行 `flyway_schema_history`(否则后端下次启动校验和不匹配会报错)—— 最容易出错,最后选。

2. **配置 + 启动 RAG 服务**:
   ```bash
   cd rag && cp .env.example .env    # 确认 DB_PASSWORD=123456
   ./.venv/Scripts/python.exe -m uvicorn app.main:app --port 8000
   ```

3. **验证链路**:
   - `GET /health` → `ollama:true, db:true`
   - `POST /ingest {"rebuild":true}` → 期望 `total_chunks ≈ 3600`
   - `POST /search {"question":"北京大学计算机复试线"}` → 返回对应 chunk
   - `POST /chat {"question":"..."}` → SSE 流式答案 + citations
   - 问库里没有的(如"哈佛大学考研分数线")→ 应回 `NO_DATA`,不编造 ← **反幻觉验证点**

4. **收尾(后续任务)**:
   - Spring Boot `/api/chat` 用 WebClient 转发 SSE 到 RAG 服务(阶段6,文档 07)。
   - 更新 `docs/05-rag.md`:embedding 从 bge → Ollama qwen3(1024→2560 维)、tsvector → pg_trgm、halfvec 的设计变更。

## 待验证/存疑点

- `ingest.py` 三条模板 SQL 的字符串拼接(`COALESCE(...||...)`)在真实数据上未跑过,可能有 NULL 拼接边界 —— ingest 首跑要看日志。
- `retrieve.py` 的 `word_similarity(%s, content)` 与 `%s <%% content` 阈值默认走 `pg_trgm.word_similarity_threshold`(默认 0.6),中文短查询可能召回偏少,必要时调低或改用 `%` 运算符组合。
- `MIN_SCORE=0.30` 是拍脑袋值,需按 `/search` 实际余弦分布校准。
