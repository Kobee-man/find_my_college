"""本地 Ollama 客户端:embedding + LLM 流式对话。

- embed:POST /api/embed,批量返回 2560 维向量。
- chat_stream:POST /api/chat stream=true,逐 token yield。
全部同步实现,FastAPI 端点用同步函数(自动跑在线程池),简单可靠。

⚠️ 显存约束:embedding 与 LLM 不能同时驻留显存(见 rag/HANDOFF.md)。
- 查询路 embed / chat 用 keep_alive=0:模型用完立即卸载,腾出显存给对方。
- ingest 用长 keep_alive:纯 embed 无 LLM 竞争,常驻避免每批重载。
- 模块级 _GPU_LOCK 串行化所有 GPU 调用,防并发下两模型同时加载。
"""
import json
import threading
from typing import Iterator

import httpx

from . import config

# 串行化所有占用显存的调用(embed / chat)。同一时刻只允许一个模型工作。
_GPU_LOCK = threading.Lock()


def embed(texts: list[str], keep_alive: str | int | None = None) -> list[list[float]]:
    """批量向量化。返回与 texts 等长的向量列表。

    keep_alive:控制 embedding 模型在显存的留存。查询路传 0(用完即卸,
    给 LLM 腾显存);ingest 传长值(如 "5m")避免每批重载。
    """
    if not texts:
        return []
    payload: dict = {"model": config.EMBED_MODEL, "input": texts}
    if keep_alive is not None:
        payload["keep_alive"] = keep_alive
    with _GPU_LOCK:
        with httpx.Client(timeout=120.0) as client:
            resp = client.post(f"{config.OLLAMA_BASE}/api/embed", json=payload)
            resp.raise_for_status()
            return resp.json()["embeddings"]


def embed_one(text: str, keep_alive: str | int | None = None) -> list[float]:
    return embed([text], keep_alive=keep_alive)[0]


def chat_stream(messages: list[dict],
                keep_alive: str | int | None = None) -> Iterator[str]:
    """流式对话,逐段 yield 文本增量(Ollama NDJSON)。

    keep_alive=0 → LLM 答完即卸,避免常驻显存撞下次查询的 embed。
    全程持 _GPU_LOCK:流式期间独占显存,直到生成结束才释放。
    """
    payload: dict = {"model": config.LLM_MODEL, "messages": messages, "stream": True}
    if keep_alive is not None:
        payload["keep_alive"] = keep_alive
    with _GPU_LOCK:
        with httpx.Client(timeout=300.0) as client:
            with client.stream(
                "POST", f"{config.OLLAMA_BASE}/api/chat", json=payload,
            ) as resp:
                resp.raise_for_status()
                for line in resp.iter_lines():
                    if not line:
                        continue
                    data = json.loads(line)
                    piece = data.get("message", {}).get("content", "")
                    if piece:
                        yield piece
                    if data.get("done"):
                        break


def health() -> bool:
    """探活:能列出模型即视为可用。"""
    try:
        with httpx.Client(timeout=5.0) as client:
            r = client.get(f"{config.OLLAMA_BASE}/api/tags")
            return r.status_code == 200
    except Exception:
        return False
