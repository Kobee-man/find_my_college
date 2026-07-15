"""请求 / 响应模型。"""
from pydantic import BaseModel


class IngestRequest(BaseModel):
    rebuild: bool = False   # True=清空重建;False=按 content_hash 增量


class IngestResponse(BaseModel):
    inserted: int
    updated: int
    skipped: int
    total_chunks: int


class Citation(BaseModel):
    chunk_id: int
    source_table: str
    source_id: int
    content: str
    score: float


class SearchRequest(BaseModel):
    question: str
    top_k: int | None = None


class SearchResponse(BaseModel):
    hits: list[Citation]


class ChatMessage(BaseModel):
    role: str   # user / assistant
    content: str


class ChatRequest(BaseModel):
    question: str
    history: list[ChatMessage] = []
