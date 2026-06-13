# 研径 · 考研择校知识库

> 基于真实院校数据的考研择校平台:院校查询、分数线趋势、专业对比、AI 问答、智能推荐。
> 单人开发 · MVP 先跑通 · 生产结构可扩展。

当前已完成 **Phase 1(前端)+ Phase 2(后端)+ 用户系统(JWT)+ 前后端联调**。
RAG 问答与推荐引擎(Phase 3)为后续工作。

---

## 技术栈(实际版本)

| 层 | 技术 |
|---|---|
| 前端 | Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 |
| 后端 | Spring Boot 3.5 + Java 21 + Spring Data JPA + Spring Security + JWT |
| 数据库 | PostgreSQL 18 + pgvector(Phase 3 备用)+ pg_trgm |
| 迁移 | Flyway |
| 文档 | springdoc-openapi(Swagger UI) |

---

## 目录结构

```
college_application_planning/
├── frontend/        Next.js 前端(7 个页面 + 共享组件)
├── backend/         Spring Boot 后端(院校接口 + 认证)
├── demo/            纯静态 HTML 原型(无需环境,双击即看)
└── docs/            设计与规划文档(架构/路线/数据库/RAG/API 契约)
```

- **演示原型**:`demo/index.html` 双击即可看 UI,不依赖任何环境。
- **正式应用**:`frontend/` + `backend/`,需 Node 与 JDK + PostgreSQL。
- **设计文档**:`docs/README.md` 是规划入口;`docs/09-api-contract.md` 是前后端接口契约。

---

## 环境要求

| 工具 | 版本 | 说明 |
|---|---|---|
| Node.js | ≥ 18.17(实测 24) | 跑前端 |
| JDK | 21+(实测 25) | 跑后端,Maven 用 JAVA_HOME |
| PostgreSQL | 16+(实测 18) | 需能创建库、启用 vector / pg_trgm 扩展 |
| Maven | 无需全局安装 | 后端自带 `mvnw` wrapper |

---

## 快速启动

### 1. 准备数据库

确保 PostgreSQL 运行中,创建库并启用扩展(默认连接用户 `postgres`):

```sql
CREATE DATABASE kaoyan WITH ENCODING 'UTF8';
\c kaoyan
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
```

> 后端连接配置在 `backend/src/main/resources/application.yml`。
> 默认 `localhost:5432/kaoyan`,用户 `postgres`,密码 `123456` —— 按你的本地环境改。

### 2. 启动后端

```bash
cd backend
./mvnw spring-boot:run        # Windows: mvnw.cmd spring-boot:run
```

首次启动会:下载依赖 → Flyway 自动建表(V1)+ 灌示例数据(V2)→ 监听 `:8080`。

- 接口文档(Swagger):http://localhost:8080/swagger-ui.html
- 健康检查:`curl http://localhost:8080/api/universities?size=1`

### 3. 启动前端

```bash
cd frontend
npm install                   # 首次
npm run dev
```

访问 http://localhost:3000。前端 SSR 会调用后端 `:8080` 取真实数据。

> 后端地址可用环境变量覆盖:`NEXT_PUBLIC_API_BASE=http://localhost:8080/api`

---

## 页面一览(前端)

| 路由 | 页面 | 数据来源 |
|---|---|---|
| `/` | 首页:Hero + 院校速览 + AI 问答 + 推荐 | 后端院校列表 |
| `/search` | 院校库:筛选侧栏 + 列表 | 后端列表 |
| `/university/[id]` | 学校详情:趋势图 + 专业表 + 学科评估 | 后端详情/录取/评估 |
| `/compare` | 专业横向对比 | 静态示例(待接后端) |
| `/recommend` | 智能推荐:冲稳保三档 | 静态示例(待 Phase 3) |
| `/login` | 登录 / 注册 | 后端 JWT |
| `/profile` | 个人中心:画像 + 收藏 + 历史 | 后端 /me + 收藏 |

---

## 接口一览(后端)

完整契约见 `docs/09-api-contract.md`。所有响应统一信封 `{ code, message, data }`,`code=0` 为成功。

### 院校(公开)
```
GET /api/universities?q=&region=&tag=&page=&size=   列表 / 搜索
GET /api/universities/{id}                          详情
GET /api/universities/{id}/admissions               趋势 + 招生专业表
GET /api/universities/{id}/assessment               学科评估
GET /api/universities/{id}/similar?limit=3          相近院校
```

### 认证
```
POST /api/auth/register   注册       公开
POST /api/auth/login      登录,返回 JWT   公开
GET  /api/auth/me         当前用户    需 Bearer token
```

---

## 认证用法(JWT)

1. **注册**:`POST /api/auth/register`,体 `{username, email?, password, nickname?}`,密码 ≥ 8 位。
2. **登录**:`POST /api/auth/login`,体 `{account, password, remember}`,`account` 支持用户名或邮箱。返回:
   ```json
   { "code": 0, "data": { "token": "...", "expiresIn": 604800, "user": {...} } }
   ```
3. **访问受保护接口**:请求头带 `Authorization: Bearer <token>`。

前端已封装在 `frontend/src/lib/auth.ts`:`auth.login()` 自动把 token 存 localStorage,
`auth.me()` 自动带 token,`auth.logout()` 清除。个人中心页未登录会自动跳转登录页。

**安全说明**:密码用 BCrypt 哈希存储(`app_user.password_hash`),绝不存明文。
JWT 密钥由 `application.yml` 的 `jwt.secret` 配置,生产应通过环境变量 `JWT_SECRET` 注入。

---

## 示例数据

`backend` 的 Flyway 脚本预置了 8 所院校(北大、清华、浙大、复旦、上交、华科、东南、南理工)
及其计算机专业的录取数据、北大的完整专业表/趋势/学科评估。

> 全部为**演示数据**,非真实分数线。真实数据采集(爬虫)属于 Phase 3。

---

## 常见问题

**端口被占用(8080 / 3000)**
旧进程未退干净。查 PID 并杀掉:
```bash
netstat -ano | grep ":8080.*LISTENING"   # 找到 PID
taskkill /PID <PID> /F                    # Windows
```

**后端启动报 Flyway 校验失败**
通常是手动改过库表与脚本不一致。开发期可重建库:`DROP DATABASE kaoyan;` 后重新执行"准备数据库"。

**前端页面数据为空 / 报错**
确认后端已在 `:8080` 运行(`curl http://localhost:8080/api/universities?size=1` 应返回 JSON)。
前后端跨域已在后端 `WebConfig` + `SecurityConfig` 放行 `localhost:3000`。

**curl 测试中文乱码 / 400**
Windows 终端可能用 GBK 编码发送中文导致后端 UTF-8 解析失败。
把 JSON 存为 UTF-8 文件后用 `--data-binary @file.json` 发送。

---

## 后续路线(Phase 3)

- **RAG 问答**:Python FastAPI 服务,院校数据向量化进 pgvector,实现真实 AI 对话(现为静态示范)。
- **推荐引擎**:后端实现规则打分,替换推荐页静态结果。
- **爬虫**:采集研招网 / 各校研究生院真实数据,替换示例数据。

详见 `docs/02-roadmap.md` 与 `docs/05-rag.md`。

