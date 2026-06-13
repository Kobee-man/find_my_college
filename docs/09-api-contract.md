# 9. API 契约文档(前端冻结版)

> 本文档由 **Phase 1 前端实际消费的数据**反推而来,是后端开发的对齐基准。
> 前端数据层 `frontend/src/lib/data.ts` 的 `DB` API 与本契约一一对应:
> 后端只需让真实接口返回**相同形状的 JSON**,前端把 `DB` 的同步函数换成 `fetch` 即可,页面逻辑不动。

## 通用约定

- **Base URL**:`/api`(经 Nginx 反代到 Spring Boot 8080)
- **格式**:请求/响应均为 `application/json; charset=utf-8`
- **鉴权**:除标注 `🔒` 外均为公开接口。`🔒` 接口需请求头 `Authorization: Bearer <JWT>`
- **时间**:ISO 8601(`2026-06-13T10:00:00Z`)
- **分页**:query 传 `page`(从 1 起)、`size`(默认 20);响应用统一信封(见下)

### 统一响应信封

```jsonc
// 成功(单对象 / 列表都包一层 data)
{ "code": 0, "data": { /* ... */ } }

// 分页列表
{ "code": 0, "data": { "items": [ /* ... */ ], "total": 138, "page": 1, "size": 20 } }

// 错误
{ "code": 40401, "message": "院校不存在", "data": null }
```

### 错误码段位

| 段 | 含义 |
|---|---|
| `0` | 成功 |
| `400xx` | 请求参数错误 |
| `401xx` | 未认证 / token 失效 |
| `403xx` | 无权限 |
| `404xx` | 资源不存在 |
| `429xx` | 限流(对话接口) |
| `500xx` | 服务端错误 |

---

## 数据模型(对应前端 TS 类型)

```ts
// University —— 院校(对应 lib/data.ts 的 University 类型)
{
  id: number,
  crest: string,        // 校徽品牌色 #RRGGBB(前端渲染徽章用)
  short: string,        // 简称单字「北」
  name: string,         // 北京大学
  en: string,           // Peking University
  city: string,         // 北京
  region: string,       // 华北 / 华东 ...(用于地区筛选)
  type: string,         // 综合 / 理工 / 师范
  code: string,         // 院校代码 10001
  tags: string[],       // ["985","211","双一流"]
  autonomous: boolean,  // 是否 34 所自划线
  csGrade: string,      // 计算机学科评估 A+/A/A-...(列表页展示)
  csRatio: string,      // 计算机报录比 "14:1"
  csLine: number,       // 计算机复试线 360
  enroll: number,       // 年招生规模
  premium: string,      // 竞争度:极高/较高/中等/较低
  intro: string         // 一句话简介
}

// ScorePoint —— 趋势点
{ year: number, line: number }

// Offering —— 招生专业行
{ major: string, college: string, degree: "学硕"|"专硕", line: number, plan: number, ratio: string }

// Assessment —— 学科评估
{ name: string, grade: string }   // grade: A+/A/A-/B+...
```

> **后端落库映射**:`University` 对应 `university` 表 + 派生字段(csGrade/csRatio/csLine 来自 `admission_data` 聚合,见 `docs/03-database.md`)。`crest`/`short` 是前端展示字段,可由后端存或前端按 name 生成。

---

## 接口清单

### 结构化数据(走 SQL,精确查询)

#### `GET /api/universities` — 院校列表 / 搜索
对应前端:`DB.universities()` / `DB.search()`,用于 `search.html` 与首页速览。

| query | 类型 | 说明 |
|---|---|---|
| `q` | string | 关键词(校名/专业模糊匹配) |
| `region` | string | 地区,如 `华东`;`全部` 或空表示不限 |
| `tag` | string | 层次过滤 `985`/`211`/`双一流`/`自划线` |
| `minGrade` | string | 学科评估下限,如 `B+` |
| `sort` | string | `grade`(默认)/`ratio`/`enroll` |
| `page` `size` | int | 分页 |

**响应**:`data` 为分页信封,`items: University[]`。

```jsonc
{ "code": 0, "data": {
  "items": [ { "id":1, "name":"北京大学", "city":"北京", "tags":["985","211","双一流"],
              "csGrade":"A", "csRatio":"14:1", "...": "..." } ],
  "total": 24, "page": 1, "size": 20 } }
```

#### `GET /api/universities/{id}` — 院校详情
对应:`DB.university(id)`,用于 `university.html` 头部与概况。

- `200` → `data: University`
- `404` → `code: 40401`(前端据此 `notFound()`)

#### `GET /api/universities/{id}/admissions` — 录取数据(趋势 + 专业表)
对应:`DB.scoreTrend(id)` + `DB.offerings(id)`,用于详情页趋势图与招生表。

| query | 说明 |
|---|---|
| `major` | 可选,指定专业看趋势;不传返回默认热门专业 |

```jsonc
{ "code": 0, "data": {
  "trend": [ {"year":2019,"line":335}, {"year":2024,"line":360} ],
  "offerings": [ {"major":"计算机科学与技术","college":"信息科学技术学院",
                  "degree":"学硕","line":360,"plan":42,"ratio":"14:1"} ] } }
```

#### `GET /api/universities/{id}/assessment` — 学科评估
对应:`DB.assessment(id)`。响应 `data: Assessment[]`。

#### `GET /api/universities/{id}/similar` — 相近院校
用于详情页侧栏。query `limit`(默认 3)。响应 `data: University[]`(可裁剪字段)。

#### `GET /api/compare` — 专业横向对比
用于 `compare.html`。

| query | 说明 |
|---|---|
| `major` | 专业名(必填) |
| `univIds` | 院校 id 列表,逗号分隔 `1,6,7` |

```jsonc
{ "code": 0, "data": {
  "major": "计算机科学与技术(学硕)",
  "columns": [ { "university": {/*University 精简*/},
                 "line":"360","ratio":"14:1","plan":"42","grade":"A","enroll":"4,100" } ] } }
```

<!--SPLIT-->

---

### RAG 问答(转发到 Python RAG 服务)

#### `POST /api/chat` — 流式对话问答
对应:首页 `ChatSection` 的对话气泡(目前前端是静态示范,接入后改为真实流式)。

**请求体**
```jsonc
{
  "sessionId": "uuid 或 null(新会话)",
  "question": "北邮和华科计算机怎么选?",
  "history": [ {"role":"user","content":"..."}, {"role":"assistant","content":"..."} ],
  "context": { "universityId": 1 }   // 可选:从某校详情页带入上下文
}
```

**响应:SSE 流**(`Content-Type: text/event-stream`)
```
event: token
data: {"delta":"两所都强"}

event: token
data: {"delta":",差异主要在"}

event: citations
data: {"items":[
  {"chunkId":102,"source":"研招网 2024","universityId":6,"snippet":"华科 2024 复试线 335..."}
]}

event: done
data: {"sessionId":"...","latencyMs":1840,"tokenUsage":740}
```

> **grounding 约定**:答案必须附 `citations`。无可靠来源时 `assistant` 文本应明确说"暂无该数据",前端不报错。对应 `docs/05-rag.md` 的防幻觉策略。

#### `GET /api/chat/sessions/{id}` 🔒 — 历史会话
用于 `profile.html` 的提问历史。响应 `data: { messages: [...] }`。

---

### 推荐(规则打分编排)

#### `POST /api/recommend` — 智能推荐
对应:`recommend.html` 的冲稳保结果。

**请求体**
```jsonc
{
  "undergradLevel": "双非一本",   // 985/211 | 双非一本 | 二本
  "targetMajor": "计算机科学与技术(学硕)",
  "mockScore": 350,
  "preferredRegions": ["华东"],
  "riskPreference": "稳"           // 冲 | 稳 | 保(影响阈值)
}
```

**响应**:按冲/稳/保分组,每条带匹配分与可解释理由。
```jsonc
{ "code": 0, "data": {
  "冲": [ { "university": {/*University 精简*/}, "matchScore": 92,
            "reason": "报录比偏高,但你的数学优势可补" } ],
  "稳": [ { "university": {/* ... */}, "matchScore": 95, "reason": "分数贴合,招生规模大,容错高" } ],
  "保": [ { "university": {/* ... */}, "matchScore": 86, "reason": "报录比友好,稳妥保底" } ] } }
```

> `matchScore` 与 `reason` 必须可溯源(基于分数差、报录比、地域、学科评估的加权),对应 `docs/02-roadmap.md` 阶段 7。

---

### 用户系统

#### `POST /api/auth/register` — 注册
请求 `{ "username","email","password" }` → `201` `data: { userId }`。

#### `POST /api/auth/login` — 登录
对应:`login.html`。请求 `{ "account","password","remember" }`。
```jsonc
{ "code": 0, "data": { "token": "jwt...", "expiresIn": 604800,
                       "user": { "id":1, "nickname":"林知遥", "role":"USER" } } }
```
失败 → `401` `code: 40101`。

#### `GET /api/users/me/profile` 🔒 — 取个人画像
对应:`profile.html` 的择校画像。
```jsonc
{ "code": 0, "data": {
  "nickname":"林知遥", "examYear":2027, "joinedAt":"2026-06-01",
  "profile": { "undergradLevel":"双非一本","undergradMajor":"软件工程",
               "targetMajor":"计算机(学硕)","mockScore":350,
               "preferredRegions":["华东"],"riskPreference":"稳" } } }
```

#### `PUT /api/users/me/profile` 🔒 — 更新画像
请求体同上 `profile` 对象 → `data: { updated: true }`。

#### `GET /api/users/me/favorites` 🔒 — 收藏院校
用于 `profile.html` 收藏区。响应 `data: University[]`。

#### `POST /api/users/me/favorites` 🔒 / `DELETE .../{universityId}` 🔒 — 增删收藏
请求 `{ "universityId": 1 }`。

---

### 数据管理(ADMIN 🔒)

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/api/admin/staging` | 待审核的爬虫数据 |
| `PUT` | `/api/admin/admissions/{id}/verify` | 人工核验通过 |
| `POST` | `/api/admin/universities` | 手动补录院校 |
| `POST` | `/api/admin/ingest/trigger` | 触发 RAG 重新向量化 |

均需 `role=ADMIN`,否则 `403` `code: 40301`。对应 `docs/04-crawler.md` 的审核流程。

---

## 前端接入步骤(给后端的对齐提示)

前端目前用 `lib/data.ts` 的同步 `DB` API。后端接口就绪后,前端改动如下(后端据此理解调用方式):

```ts
// 现在(mock,同步)
const u = DB.university(1);

// 接入后(真实 API,异步)
const res = await fetch(`/api/universities/1`);
const { data } = await res.json();   // data 形状 = University,与 mock 完全一致
```

**关键**:只要后端返回的 JSON 字段名与「数据模型」一节一致,前端页面**零改动**。字段对不上是联调期最大的坑,以本文档为准。

---

## MVP 边界说明

| 能力 | Phase 1 前端 | 待后端补齐 |
|---|---|---|
| 页面 / 交互 / 信息架构 | ✅ 完成 | — |
| 数据 | mock(8 校示例) | 真实数据(爬虫 + 入库) |
| 登录鉴权 | 假登录(直接跳转) | JWT 真实鉴权 |
| AI 问答 | 静态气泡示范 | 真实 RAG 流式 |
| 推荐 | 静态结果 | 规则打分引擎 |
| 收藏 / 画像持久化 | 无 | DB 持久化 |

**结论**:前端已是合格的 **Phase 1 前端 MVP**,可作为前后端联调的稳定基线;距离**可上线产品 MVP**,还需 Phase 2(后端 + 爬虫)与 Phase 3(RAG + 推荐)。

