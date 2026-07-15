"""数据库连接(psycopg2 简单池)。与后端/爬虫同库 kaoyan。

RAG 服务只读结构化表(ingest 源)+ 读写 document_chunk(向量表),
绝不碰 admission_data 等权威表的值。
"""
from contextlib import contextmanager

import psycopg2
from psycopg2.pool import SimpleConnectionPool

from . import config

_pool: SimpleConnectionPool | None = None


def init_pool(minconn: int = 1, maxconn: int = 5) -> None:
    global _pool
    if _pool is None:
        _pool = SimpleConnectionPool(minconn, maxconn, **config.DB)


def close_pool() -> None:
    global _pool
    if _pool is not None:
        _pool.closeall()
        _pool = None


@contextmanager
def get_conn():
    """借还连接。异常回滚,正常提交。"""
    if _pool is None:
        init_pool()
    conn = _pool.getconn()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        _pool.putconn(conn)
