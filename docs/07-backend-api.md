# 7. 后端 API 设计 (Spring Boot)

## REST API 列表

### 结构化数据
```
GET    /api/universities                 列表(分页+筛选)
GET    /api/universities/{id}            详情
GET    /api/universities/{id}/admissions 录取数据(按年)
GET    /api/majors/{id}/compare          专业横向对比
GET    /api/disciplines/assessment       学科评估查询
```

### RAG 问答(转发到 Python RAG 服务)
```
POST   /api/chat                         流式问答(SSE 透传)
GET    /api/chat/sessions/{id}           历史会话
```

### 用户系统
```
POST   /api/auth/register
POST   /api/auth/login                   返回 JWT
GET    /api/users/me/profile
PUT    /api/users/me/profile
```

### 推荐
```
POST   /api/recommend                    入参用户画像,出院校列表
```

### 数据管理(ADMIN)
```
POST   /api/admin/universities           手动补录
PUT    /api/admin/admissions/{id}/verify 人工核验
GET    /api/admin/staging                待审核数据
POST   /api/admin/ingest/trigger         触发 RAG 重新向量化
```

## 分层架构

```
Controller → Service → Repository(JPA)
```

- **RAG 转发**:用 `WebClient` 调 Python 服务,透传 SSE 到前端。
- **异常处理**:统一 `@RestControllerAdvice` + 标准错误响应体。
- **鉴权**:JWT 过滤器 + 方法级 `@PreAuthorize`(ADMIN 接口保护)。
- **限流**:对话接口防刷(如 Bucket4j 或 Redis 限流)。
- **API 文档**:springdoc-openapi 自动生成 Swagger UI。
- **DB 迁移**:Flyway,SQL 脚本版本化,可重放。

## 推荐接口实现(MVP 规则打分)

```
POST /api/recommend
入参: { undergradLevel, mockScore, targetMajorId, preferredProvinces, riskPreference }

打分维度(加权):
  - 分数匹配度(估分 vs 历年录取线差值)
  - 报录比(竞争度)
  - 地域偏好命中
  - 学科评估等级
  - 风险偏好(冲/稳/保 调整阈值)

出参: Top10 院校 + 每条可解释理由(数据可溯源)
```

后期可在规则打分上叠加 LLM 解释层,生成自然语言推荐说明。
