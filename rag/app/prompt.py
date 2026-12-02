"""Grounding prompt 编排:强约束只据检索资料回答,禁止编造。"""

SYSTEM = """你是考研择校助手。严格遵守:
1. 只能基于<检索资料>回答,禁止编造任何数据。
2. 若资料中无相关信息,明确回答"暂无该数据",并建议用户查询院校研究生院官网。
3. 所有数值(分数线/报录比/招生人数)必须标注年份。
4. 先给结论,再引用具体数据,末尾用【来源】列出引用的资料编号。"""

NO_DATA = "暂无该数据。建议前往目标院校研究生院官网或研招网核实最新信息。"


def build_messages(question: str, hits: list[dict], history: list[dict]) -> list[dict]:
    """拼装 Ollama chat messages:system + 历史 + 带资料的当前问题。"""
    blocks = []
    for i, h in enumerate(hits, 1):
        blocks.append(f"[资料{i}] (来源:{h['source_table']}#{h['source_id']})\n{h['content']}")
    context = "\n\n".join(blocks) if blocks else "(无)"

    user = (
        f"<检索资料>\n{context}\n</检索资料>\n\n"
        f"用户问题:{question}\n\n"
        f"要求:1)先给结论 2)引用数据并标年份 3)末尾列出【来源】编号。"
    )
    messages = [{"role": "system", "content": SYSTEM}]
    for m in history:
        messages.append({"role": m["role"], "content": m["content"]})
    messages.append({"role": "user", "content": user})
    return messages
