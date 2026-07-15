"""文档解析:PDF / Word(.docx) / Excel(.xlsx) → 纯文本 → 切块。

管理员上传的文档正文交给这里抽取,切成 ~CHUNK_SIZE 字的块(带重叠),
每块作为一个可检索单元入 document_chunk。表格转成行文本,保留结构语义。
"""
from __future__ import annotations

import re

# 切块参数:中文按字数,不按 token(embedding 模型上下文足够)
CHUNK_SIZE = 500     # 每块目标字数
CHUNK_OVERLAP = 80   # 相邻块重叠字数,避免切断语义

SUPPORTED = {"pdf", "docx", "xlsx"}


def detect_type(filename: str) -> str | None:
    """按扩展名判定类型;不支持返回 None。"""
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext == "xls":
        ext = "xlsx"   # openpyxl 只读 xlsx,老 xls 不支持(调用方应拦)
    if ext == "doc":
        ext = "docx"
    return ext if ext in SUPPORTED else None


def extract_text(path: str, file_type: str) -> str:
    """按类型分派解析,返回合并后的纯文本。"""
    if file_type == "pdf":
        return _extract_pdf(path)
    if file_type == "docx":
        return _extract_docx(path)
    if file_type == "xlsx":
        return _extract_xlsx(path)
    raise ValueError(f"不支持的文件类型: {file_type}")


def _extract_pdf(path: str) -> str:
    """PDF:逐页取文本;页内表格转成 '单元格 | 单元格' 的行文本。"""
    import pdfplumber

    parts: list[str] = []
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            txt = page.extract_text() or ""
            if txt.strip():
                parts.append(txt)
            for table in page.extract_tables():
                for r in table:
                    cells = [c.strip() for c in r if c and c.strip()]
                    if cells:
                        parts.append(" | ".join(cells))
    return "\n".join(parts)


def _extract_docx(path: str) -> str:
    """Word:段落 + 表格行。"""
    import docx

    doc = docx.Document(path)
    parts: list[str] = [p.text for p in doc.paragraphs if p.text.strip()]
    for table in doc.tables:
        for row in table.rows:
            cells = [c.text.strip() for c in row.cells if c.text.strip()]
            if cells:
                parts.append(" | ".join(cells))
    return "\n".join(parts)


def _extract_xlsx(path: str) -> str:
    """Excel:逐 sheet 逐行,非空单元格拼成行文本,带 sheet 名前缀。"""
    import openpyxl

    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    parts: list[str] = []
    for ws in wb.worksheets:
        parts.append(f"【工作表:{ws.title}】")
        for row in ws.iter_rows(values_only=True):
            cells = [str(c).strip() for c in row if c is not None and str(c).strip()]
            if cells:
                parts.append(" | ".join(cells))
    wb.close()
    return "\n".join(parts)


def chunk_text(text: str) -> list[str]:
    """把长文本切成带重叠的块。先按段落聚合,超长段落再按字数硬切。"""
    # 归一空白:多个空行/空格压缩,保留段落边界
    text = re.sub(r"[ \t]+", " ", text)
    paragraphs = [p.strip() for p in re.split(r"\n{1,}", text) if p.strip()]

    chunks: list[str] = []
    buf = ""
    for para in paragraphs:
        # 单段就超长 → 先冲掉 buf,再把该段硬切
        if len(para) > CHUNK_SIZE:
            if buf:
                chunks.append(buf)
                buf = ""
            chunks.extend(_hard_split(para))
            continue
        if len(buf) + len(para) + 1 <= CHUNK_SIZE:
            buf = f"{buf}\n{para}" if buf else para
        else:
            chunks.append(buf)
            # 新块带上一块尾部 overlap,保语义连续
            tail = buf[-CHUNK_OVERLAP:] if len(buf) > CHUNK_OVERLAP else buf
            buf = f"{tail}\n{para}"
    if buf:
        chunks.append(buf)
    return [c.strip() for c in chunks if c.strip()]


def _hard_split(s: str) -> list[str]:
    """超长无分段文本:按 CHUNK_SIZE 步进硬切,带 overlap。"""
    step = CHUNK_SIZE - CHUNK_OVERLAP
    return [s[i:i + CHUNK_SIZE] for i in range(0, len(s), step)]
