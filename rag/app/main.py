"""FastAPI 路由:/health /ingest /search /chat(SSE 流式)。

/chat 反幻觉:向量最高相似 < MIN_SCORE → 直接回"暂无数据",不调 LLM。
"""
import json
import os
import tempfile
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import StreamingResponse

from . import config, db, extract, ingest, ollama, prompt, retrieve
from .schemas import (ChatRequest, IngestRequest, IngestResponse,
                      SearchRequest, SearchResponse)


@asynccontextmanager
async def lifespan(app: FastAPI):
    db.init_pool()
    yield
    db.close_pool()


app = FastAPI(title="研径 RAG 服务", version="0.1.0", lifespan=lifespan)


@app.get("/health")
def health():
    ok_db = True
    try:
        with db.get_conn() as conn, conn.cursor() as cur:
            cur.execute("SELECT count(*) FROM document_chunk")
            chunks = cur.fetchone()[0]
    except Exception as e:  # noqa: BLE001
        ok_db, chunks = False, str(e)
    return {"ollama": ollama.health(), "db": ok_db, "chunks": chunks,
            "embed_model": config.EMBED_MODEL, "llm_model": config.LLM_MODEL}


@app.post("/ingest", response_model=IngestResponse)
def do_ingest(req: IngestRequest):
    return ingest.run(rebuild=req.rebuild)


@app.post("/ingest/document")
async def ingest_document(
    file: UploadFile = File(...),
    source_note: str = Form(""),
    uploaded_by: int | None = Form(None),
):
    """上传单个 PDF/Word/Excel → 解析切块 → 向量化入库。

    经后端 /api/admin/documents(ADMIN 鉴权)转发,不直接对外。
    同步处理:小文档秒级,返回切块数;失败回 400 并记 document_file.error。
    """
    file_type = extract.detect_type(file.filename or "")
    if file_type is None:
        raise HTTPException(400, f"不支持的文件类型(仅 pdf/docx/xlsx): {file.filename}")

    data = await file.read()
    if not data:
        raise HTTPException(400, "空文件")

    # 存临时文件供解析库按路径读
    suffix = "." + file_type
    fd, tmp_path = tempfile.mkstemp(suffix=suffix)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)

        # 建 document_file 记录(pending)
        with db.get_conn() as conn, conn.cursor() as cur:
            cur.execute(
                "INSERT INTO document_file (filename, file_type, source_note, uploaded_by) "
                "VALUES (%s,%s,%s,%s) RETURNING id",
                (file.filename, file_type, source_note or None, uploaded_by))
            file_id = cur.fetchone()[0]

        result = ingest.ingest_file(file_id, tmp_path, file_type)
        if result.get("status") == "failed":
            raise HTTPException(400, result.get("error", "文档解析失败"))
        return {"filename": file.filename, **result}
    finally:
        try:
            os.remove(tmp_path)
        except OSError:
            pass


@app.post("/search", response_model=SearchResponse)
def do_search(req: SearchRequest):
    hits, _ = retrieve.search(req.question, req.top_k)
    return {"hits": hits}


def _sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


@app.post("/chat")
def chat(req: ChatRequest):
    hits, best = retrieve.search(req.question)

    def gen():
        # 反幻觉:检索置信度不足 → 不调 LLM
        if best < config.MIN_SCORE or not hits:
            yield _sse("token", {"text": prompt.NO_DATA})
            yield _sse("done", {"citations": [], "grounded": False})
            return
        history = [m.model_dump() for m in req.history]
        messages = prompt.build_messages(req.question, hits, history)
        # keep_alive=0:LLM 答完即卸,避免常驻显存撞下次查询的 embed
        for piece in ollama.chat_stream(messages, keep_alive=config.CHAT_KEEP_ALIVE):
            yield _sse("token", {"text": piece})
        yield _sse("done", {"citations": hits, "grounded": True})

    return StreamingResponse(gen(), media_type="text/event-stream")
