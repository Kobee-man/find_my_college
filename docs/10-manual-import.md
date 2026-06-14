# 10. 人工录入指南 · 复试线 / 报录比

> 真实复试线/报录比普遍被反爬(官网图片化、研招网深层 SPA、机构站图片),
> 无法规模化爬取。本指南说明如何**人工把核实过的真实数据**录入系统,
> 经多源加权仲裁后进入正式表,供前端展示。

## 何时用人工录入

- 某院校某专业的复试线/报录比无法从可解析源自动采集。
- 你已从**官方/多源交叉核实**得到准确数值(宁缺毋滥,不确定就别录)。
- 需要快速给少数重点院校补上招牌数据。

## 总流程

```
填 CSV(data/admissions_seed.csv)
  → python -m scripts.import_admissions --dry   预览校验
  → python -m scripts.import_admissions          写入候选 + 仲裁
  → 仲裁结果落 admission_data(verified=FALSE)
  → (人工终审无误后,可在库中将该行置 verified=TRUE)
```

录入数据 source 记为 `人工录入(官方核实)`,类型 `official`,权重 **0.9**。
但产出一律标 `verified=FALSE` —— 程序不自动认定权威,需人工终审。

## CSV 格式

文件:`crawler/data/admissions_seed.csv`,UTF-8 编码。

| 列 | 含义 | 必填 | 示例 |
|---|---|---|---|
| `univ_code` | 院校代码(库中已有的 5 位 university.code) | 是 | `10003` |
| `major_name` | 专业名 | 是 | `计算机科学与技术` |
| `degree_type` | 学硕 / 专硕 | 是 | `学硕` |
| `college` | 开设院系 | 是 | `计算机系` |
| `year` | 年份 | 是 | `2024` |
| `score_line` | 复试线(总分 0-500) | 否 | `350` |
| `plan` | 计划招生数 | 否 | `60` |
| `applied` | 报名数 | 否 | `780` |
| `enrolled` | 录取数 | 否 | `60` |
| `ratio` | 报录比(留空则按 applied/enrolled 派生) | 否 | `13.0` |
| `source_note` | 来源说明(务必可追溯:官网链接/公布出处) | 是 | `"清华研究生院公示"` |

### 填写规则(数据正确性)

- **数值留空 = NULL**,不要填 0(填 0 会污染统计)。
- `score_line` 超出 0-500、人数为负 → 脚本自动剔除该值(置 NULL)。
- `univ_code` 必须是库中已存在的院校代码,否则该行跳过并提示。
- `ratio` 不填时,若 applied 与 enrolled 都有,自动算 `applied/enrolled`(保留 2 位)。
- 以 `#` 开头的行是注释,`EXAMPLE_` 前缀的行是示范模板 —— 都会被跳过。
- `source_note` 是溯源凭证,务必填真实出处,便于人工终审复核。

### 示例

```csv
univ_code,major_name,degree_type,college,year,score_line,plan,applied,enrolled,ratio,source_note
10003,计算机科学与技术,学硕,计算机系,2022,325,,,,,"清华研究生院/研招网汇总多源一致"
10001,计算机科学与技术,学硕,信息科学技术学院,2024,360,42,588,42,14.0,"北大软微官网公示"
```

## 运行

```bash
cd crawler
source .venv/Scripts/activate          # Windows Git Bash
python -m scripts.import_admissions --dry   # 预览:打印将录入的值与仲裁结果,不写库
python -m scripts.import_admissions         # 正式写入
```

`--dry` 会逐行打印解析出的复试线/报录比和统计(有效行/跳过/非法),**务必先 dry 核对**。

## 录入后

1. 脚本把每行写为 `admission_candidate`(候选,带 source+权重),再仲裁写 `admission_data`。
2. 同一 (offering, year) 有多个来源时,**取权重最高源的值**(见 [arbitrate](../crawler/yanjing/arbitrate.py))。
3. 仲裁结果 `verified=FALSE`。人工核对无误后,可手动:
   ```sql
   UPDATE admission_data SET verified = TRUE
   WHERE offering_id = ? AND year = ? ;
   ```
4. 前端详情页**自动展示**(后端 `AdmissionService` 聚合 trend + 专业表),无需改代码。

## 与国家线兜底的关系

- 录入了真实校线的专业 → 详情页显示该校真实复试线趋势。
- 未录入的专业 → 详情页显示**国家线参考卡**(明确标注"国家线",非校线)。
- 国家线 ≠ 校线:国家线是进入复试的最低基准,院校实际复试线通常更高。

## 红线

- **不确定的数据不录**。逐校逐专业逐年的复试线极易出错,务必官方/多源交叉核实。
- 录入值与 `source_note` 出处必须一致,留作终审凭证。
- 不覆盖已 `verified=TRUE` 的行(脚本已保护)。
