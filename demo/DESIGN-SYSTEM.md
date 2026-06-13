# 研径 · 页面设计规范

> 本文档定义 demo 的视觉与结构规范,供后续新增页面 / 迁移 Next.js 时保持一致。
> 所有页面共享 `assets/theme.css`(样式)与 `assets/theme.js`(配置/动画/导航页脚注入)。

## 设计读法(Design Read)

- **页面类型**:教育信息平台(查询 + 对话 + 推荐)
- **受众**:考研学生,需要快速查数据、看趋势、做决策
- **风格**:浅色学术风,克制但不单调
- **三档拨盘**:VARIANCE 7 / MOTION 5 / DENSITY 4

---

## 1. 设计 Token

### 颜色(锁定,全站统一)

| Token | 值 | 用途 |
|---|---|---|
| `ink` | `#1B1A17` | 主文字、深色块、强调按钮 |
| `paper` | `#FBFAF7` | 页面背景(暖白) |
| `accent` | `#2B4C8C` | 站点主色,学术靛蓝。链接/高亮/CTA |
| `accent-soft` | `#EAF0F9` | 主色浅底,标签/选中态 |
| `accent-deep` | `#1E3666` | 主色 hover 加深 |
| `line` | `rgba(27,26,23,0.08)` | 所有 hairline 边框 |

**配色铁律(Color Consistency Lock)**:
- 站点主色**只用一个** accent 靛蓝,所有页面、所有区块一致。
- **校徽是唯一的例外**:每所学校用其品牌色(清华紫 `#660874`、北大红 `#94070A`、浙大蓝 `#003F88`、复旦绿 `#0F4C3A`、上交蓝 `#1B3A6B` 等)。色彩丰富来自校徽,不来自 UI 控件。
- 状态色仅用于语义:红=冲/高竞争,绿=稳/专硕,靛=保/学硕。不滥用。

### 字体

- 正文:`Noto Sans SC`(300/400/500/700/900)
- 标题:`Noto Serif SC`(600/700/900)— 仅用于标题、数字、校徽简称,营造学术感
- 数字统一用 serif 加粗,强化"数据"质感

### 圆角(Shape Lock)

| 场景 | 圆角 |
|---|---|
| 大卡片 | `rounded-2.5xl`(1.4rem) |
| 中卡片/输入框 | `rounded-2xl` |
| 小标签/按钮内元素 | `rounded-lg` / `rounded-xl` |
| 药丸按钮、标签、校徽 | `rounded-full` |

### 间距

- 页面容器:`max-w-6xl mx-auto px-5`
- 区块纵向:`py-12` ~ `py-24`(首页营销区用大间距,功能页用中间距)
- 卡片内边距:`p-5` ~ `p-6`

---

## 2. 复用组件

### 浮岛玻璃导航 + 页脚
由 `theme.js` 的 `injectChrome()` 自动注入。页面只需放占位元素:
```html
<div data-shared="nav"></div>
<!-- 页面内容 -->
<div data-shared="footer"></div>
```
导航项由 `window.SITE_NAV` 单一数据源驱动,改一处全站生效。

### 校徽 SVG
用 `theme.js` 的 `crest(color, char, size)` 生成圆形校徽:
```js
crest('#94070A', '北', 56)  // 品牌色底 + 白色简称
```
> 说明:这是**定制徽章**,非各校官方 logo。离线可渲染、规避版权。真实产品若要官方校徽需单独授权。

### 卡片
```html
<div class="rounded-2.5xl bg-white hairline card-soft p-6 lift">…</div>
```
- `hairline` = 统一细边框
- `card-soft` = 柔和投影(带背景色调,无纯黑阴影)
- `lift` = hover 上抬 6px(可选)

### 标签
```html
<span class="tag rounded bg-accent-soft text-accent px-1.5 py-0.5">985</span>
```

### 入场动画
给元素加 `class="reveal"`,`theme.js` 会用 IntersectionObserver 触发淡入上滑。
脚本动态生成的列表,生成后手动加 `.in`:
```js
document.querySelectorAll('#results .reveal').forEach(el => el.classList.add('in'));
```

---

## 3. 页面清单

| 文件 | 页面 | 核心内容 | 布局家族 |
|---|---|---|---|
| `index.html` | 首页 | Hero + 院校速览 + AI 问答 + 推荐 + CTA | 营销长页 |
| `search.html` | 院校库 | 左筛选侧栏 + 右结果列表 + 分页 | 侧栏 + 列表 |
| `university.html` | 学校详情 | 头部 + 数据条 + 趋势折线图 + 专业表 + 评估侧栏 | 主栏 + 侧栏 |
| `compare.html` | 专业对比 | 多校横向对比表 + AI 解读 | 数据表 |
| `recommend.html` | 智能推荐 | 表单侧栏 + 冲稳保三档结果 | 表单 + 结果 |
| `login.html` | 登录/注册 | 居中卡片 + 登录/注册 tab 切换 | 居中表单 |
| `profile.html` | 个人中心 | 画像侧栏 + 收藏院校 + 提问历史 | 主栏 + 侧栏 |

**布局多样性**:7 个页面用了多种不同布局家族,避免雷同。

---

## 3.5 数据层(`assets/data.js`)

所有页面的院校/专业数据集中在 `data.js`,通过 `window.DB` 只读 API 读取,模拟后端接口:

| 方法 | 对应后端契约 | 返回 |
|---|---|---|
| `DB.universities()` | `GET /api/universities` | 全部院校数组 |
| `DB.university(id)` | `GET /api/universities/{id}` | 单所院校 |
| `DB.search({region, tag})` | `GET /api/universities?...` | 筛选结果 |
| `DB.scoreTrend(id)` | `GET /api/universities/{id}/admissions` | 分数线趋势 |
| `DB.offerings(id)` | — | 招生专业表 |
| `DB.assessment(id)` | `GET /api/disciplines/assessment` | 学科评估 |

> **切真实 API**:只需把 `data.js` 里的同步数组替换为 `fetch('/api/...')`,`DB` 方法改成返回 Promise,页面读取逻辑随之改 `await`。数据结构已对齐 `docs/06-frontend.md` 的 API 契约。

---

## 3.6 移动端菜单

由 `theme.js` 的 `initMobileMenu()` 自动提供,所有用 `data-shared="nav"` 的页面生效:
- `<768px` 显示汉堡按钮,点击 morph 成 X
- 全屏玻璃菜单(`backdrop-blur-2xl`),菜单项错落淡入
- 点链接或再次点击关闭,打开时锁定 body 滚动

---

## 4. 数据可视化约定

- **趋势** → SVG 折线图(`university.html`),面积填充用 `accent` 7% 透明
- **对比/分布** → 迷你柱状图(首页 Hero)或横向对比表
- **匹配度/占比** → 细进度条,`accent-soft` 轨道 + `accent` 填充,无背景大色块
- 图表底部统一标注数据来源与"示例数据"

---

## 5. 内容与无障碍约定

- **数据真实性**:demo 所有数字为示例,每个图表/页脚标注"以官方公布为准"。接入真实数据在 Phase 2/3。
- **grounding 体现**:AI 问答与解读卡一律带"来源"标签,呼应 RAG 防幻觉设计。
- **无障碍**:`prefers-reduced-motion` 下关闭所有动画;表单 label 在控件上方;对比色满足可读性。
- **响应式**:`md`/`lg` 断点;多栏布局在 `<768px` 收成单列;视口高度用 `min-h-[100dvh]` 不用 `h-screen`。

---

## 6. 新增页面清单(Checklist)

新建页面时按此步骤,即可自动获得一致外观:

1. 复制任一功能页的 `<head>`(引 tailwind CDN → theme.js →(需数据则加 data.js)→ 字体 → theme.css,顺序不能乱)
2. `<body>` 顶部放 `<div class="grain"></div>` 和 `<div data-shared="nav"></div>`
3. 内容区用 `max-w-6xl mx-auto px-5`
4. 卡片用 `rounded-2.5xl bg-white hairline card-soft`
5. 需要动画的块加 `reveal`
6. 校徽一律用 `crest()`,不手写 SVG
7. 底部放 `<div data-shared="footer"></div>`
8. 主色只用 accent,校徽才用品牌色
