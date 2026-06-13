# 8. 部署方案

## 本地开发结构

```
project-root/
├── frontend/          # Next.js
├── backend/           # Spring Boot
├── rag-service/       # FastAPI + LangChain
├── crawler/           # Scrapy
├── db/migrations/     # Flyway SQL
└── docker-compose.yml
```

## Docker 拆分(docker-compose)

```yaml
services:
  postgres:      # pgvector/pgvector:pg16 镜像(自带扩展)
  redis:         # 热点查询缓存
  backend:       # Spring Boot (8080)
  rag-service:   # FastAPI (8000)
  frontend:      # Next.js (3000)
  nginx:         # 反代 + 静态资源 + SSL
  # crawler 不常驻,用 docker run 按需/定时跑
```

## 部署要点

- **PostgreSQL**:直接用 `pgvector/pgvector:pg16` 镜像,免装扩展。
- **RAG 服务**:embedding 模型首次启动下载到挂载卷,避免重复下载。
- **前后端分离**:Next.js 独立部署(Vercel 或自托管 Node),
  通过 Nginx 统一域名 + `/api` 路由到后端。
- **LLM**:走 API 不自托管(单人开发不养 GPU)。
- **embedding/rerank**:本地 CPU 跑 bge 即可。
- **生产优化**:
  - Redis 缓存学校详情/分数线等读多写少数据。
  - 对话接口限流。
  - 日志落盘 + 基础监控(如 Spring Actuator + Prometheus)。

## 服务端口规划

| 服务 | 端口 | 对外 |
|---|---|---|
| Nginx | 80/443 | ✅ 唯一入口 |
| frontend | 3000 | 经 Nginx |
| backend | 8080 | 经 Nginx `/api` |
| rag-service | 8000 | 仅内网(backend 调用) |
| postgres | 5432 | 仅内网 |
| redis | 6379 | 仅内网 |

RAG 服务、数据库、缓存均不直接对外,只经 backend 访问 —— 缩小攻击面。

## 启动验收

一键 `docker compose up` 起全栈,前端可访问,接口可调,RAG 问答可跑通。
