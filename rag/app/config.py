"""环境变量集中读取。模型名 / 维度 / 检索阈值一处定义,避免散落。"""
import os

from dotenv import load_dotenv

load_dotenv()

# —— 数据库(与后端、爬虫同库 kaoyan)——
DB = dict(
    host=os.getenv("DB_HOST", "localhost"),
    port=os.getenv("DB_PORT", "5432"),
    dbname=os.getenv("DB_NAME", "kaoyan"),
    user=os.getenv("DB_USER", "postgres"),
    password=os.getenv("DB_PASSWORD", ""),
)

# —— 本地 Ollama ——
OLLAMA_BASE = os.getenv("OLLAMA_BASE", "http://localhost:11434")
EMBED_MODEL = os.getenv("EMBED_MODEL", "qwen3_embedding:latest")
LLM_MODEL = os.getenv("LLM_MODEL", "qwen3.5:4b")
EMBED_DIM = 2560  # qwen3_embedding 实测维度,与 document_chunk.embedding halfvec(2560) 绑定

# —— 显存串行:embedding 与 LLM 不能同时驻留(见 HANDOFF.md)——
# 查询路 / chat 用完即卸(0),给对方腾显存;ingest 纯 embed 常驻避免每批重载。
QUERY_KEEP_ALIVE = os.getenv("QUERY_KEEP_ALIVE", "0")     # /search /chat 的查询 embed
CHAT_KEEP_ALIVE = os.getenv("CHAT_KEEP_ALIVE", "0")       # /chat 的 LLM
INGEST_KEEP_ALIVE = os.getenv("INGEST_KEEP_ALIVE", "5m")  # ingest 批量 embed

# —— 检索 / 反幻觉参数 ——
TOP_K = int(os.getenv("TOP_K", "5"))
CANDIDATE_K = int(os.getenv("CANDIDATE_K", "20"))
RRF_K = int(os.getenv("RRF_K", "60"))
# 反幻觉阈值:best_cosine < MIN_SCORE → 判"暂无数据"不调 LLM。
# 实测校准(2026-07-15):库内真实查询 best≈0.71(北大计算机复试线);
# 库外无关查询 best≈0.48(哈佛/MIT)——qwen3 对"XX大学+考研"同构句式语义底噪高,
# 0.30 拦不住幻觉。取 0.55(两者中间偏上,留安全边距)。
MIN_SCORE = float(os.getenv("MIN_SCORE", "0.55"))

RAG_PORT = int(os.getenv("RAG_PORT", "8000"))
