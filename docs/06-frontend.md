# 6. 前端设计(优先做)

## 技术选型

Next.js 14(App Router)+ TypeScript + TailwindCSS + shadcn/ui + TanStack Query + MSW(mock)。

**理由**:
- 教育信息站需要 **SEO**(SSR/SSG 让学校详情页被搜索引擎收录)。
- 对话页需要**流式**(SSE)。
- Next.js 一套搞定内容页 + 应用页。

## 页面结构

```
/                     首页: 搜索框 + 热门院校 + 入口导航
/search               搜索结果页: 学校/专业列表 + 筛选(地区/985/学科)
/university/[id]      学校详情: 概况 + 招生专业 + 分数线趋势图 + 学科评估
/major/[id]           专业对比: 多校同专业横向对比
/chat                 对话问答页: 流式对话 + 来源引用卡片
/recommend            推荐页: 填背景 → 出院校列表 + 理由
/login /profile       用户系统
/admin                数据管理(管理员): 数据审核/补录
```

## API 契约(mock 先行,冻结后给后端)

```
GET  /api/universities?province=&level=&q=&page=
GET  /api/universities/{id}
GET  /api/universities/{id}/admissions?year=        # 趋势数据
GET  /api/majors/{id}/compare?univIds=
POST /api/chat (SSE)                                  # 流式问答
POST /api/recommend                                   # 推荐
POST /api/auth/login  /register
```

**关键**:阶段 1 用 MSW 拦截这些请求返回假数据。契约冻结后成为后端开发依据,
后端只需让真实接口形状与之一致,前端切掉 MSW 即可直连。

## 用户体验流程

```
搜索查到学校
  → 看详情/趋势图
  → 有疑问点"问 AI"(带着上下文跳对话页)
  → 对话中可触发"帮我推荐类似院校"
  → 填背景出推荐列表
```

三个核心动作(**查 / 问 / 荐**)互相串联,不是孤岛。

## 组件分层建议

- `components/ui/` — shadcn 基础组件
- `components/university/` — 学校卡片、趋势图、专业表
- `components/chat/` — 消息气泡、来源引用卡片、流式渲染
- `lib/api/` — API client(统一封装,mock 与真实切换只改 baseURL)
- `mocks/` — MSW handlers + 假数据
