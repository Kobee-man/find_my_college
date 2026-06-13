# 5. RAG 系统设计(重点)

## Embedding 模型选择

- **中文优先**:`bge-large-zh-v1.5`(1024 维)或 `bge-m3`(支持稠密+稀疏)。
  考研语料是中文,英文模型效果差。
- **部署**:本地用 sentence-transformers 跑(CPU 可行),或调 API(通义/智谱 embedding)。
  MVP 用本地 `bge-large-zh-v1.5`。
- **维度绑定**:一旦选定就固定,`vector(1024)` 与之绑定。换模型需重建 HNSW 索引。

## Chunking 策略(按 学校/专业/年份 结构化切分)

不是无脑滑窗,而是按数据结构切:

- **结构化数据 → 模板化成自然语言再 embed**。例:
  > "北京大学 计算机科学与技术(学硕)2024年:计划招生30人,报名450人,
  > 报录比15:1,复试线320分,英语单科50分。"
- 一个 chunk = 一个(学校,专业,年份)单元 → 检索粒度天然对齐用户问题。
- **长文本**(招生简章/专业介绍)→ 按段落语义切,512 token 左右,overlap 50。
- 每个 chunk 带元数据 `university_id/major_id/year` → 支持**先过滤再向量检索**。

## 向量存储

pgvector + HNSW(`vector_cosine_ops`)。
结构化数据量级下 pgvector 足够,不必上专用向量库(省运维)。

## 检索策略(Hybrid)

```
1. 元数据预过滤:
   若问题含明确学校/年份 → WHERE university_id=? AND year=?
2. 并行两路:
   a. 向量检索: embedding <=> query_vec ORDER BY 距离 LIMIT 20
   b. 全文检索: tsv @@ to_tsquery(query) 取 ts_rank LIMIT 20
3. RRF 融合: score = Σ 1/(k+rank), k=60
4. (可选)rerank: bge-reranker-v2 对 top20 重排取 top5
```

## Prompt 设计(考研问答 grounding)

```
系统: 你是考研择校助手。只能基于<检索资料>回答,禁止编造数据。
若资料中无相关信息,明确回答"暂无该数据",并建议用户查询官方来源。
所有数值必须标注年份和来源。

<检索资料>
{retrieved_chunks_with_source}
</检索资料>

历史对话: {history}
用户问题: {question}

要求: 1)先给结论 2)引用具体数据并标年份 3)末尾列出来源
```

## 避免幻觉(grounding 多层防线)

1. **能查表的走 SQL**:精确数值(某校某专业分数线)直接结构化查询,不进 LLM。
2. **强约束 prompt**:无资料就说没有。
3. **citations 强制**:答案带 chunk 来源,前端可点开原始数据核对。
4. **数值后校验**:答案中关键数字与检索 chunk 做正则比对,不一致则降级提示。
5. **置信度阈值**:检索最高分低于阈值 → 不调 LLM,直接提示"未找到足够信息"。

## LangChain4j 替代方案(单语言路线)

若想避免 Python 微服务,可用 LangChain4j 在 Spring Boot 内实现:
- embedding:调 API 或用 ONNX 跑 bge。
- 检索:pgvector 的 JDBC 查询自行编排(LangChain4j 的 PgVectorEmbeddingStore)。
- 代价:rerank/chunking 生态弱,需更多手写代码。
- 建议:MVP 阶段若团队只熟 Java,可走此路;追求检索质量则用 Python 服务。
