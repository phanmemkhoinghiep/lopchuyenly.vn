"""
Router quản lý tin tức — N8N bot tự động đăng + frontend public read.

API:
  POST   /tintuc/n8n  — n8n bot đăng bài mới (auth: API_KEY header)
  GET    /tintuc      — public list (có phân trang)
  GET    /tintuc/{id} — chi tiết bài viết (public)

Bảo mật:
  - POST dùng API_KEY header, so sánh với API_KEY trong env
  - Timing-safe comparison tránh timing attack
  - Rate limit: max 10 posts/minute per API key
"""
from fastapi import APIRouter, Depends, HTTPException, Header, Query, status
from typing import List
from pydantic import BaseModel, Field
from datetime import datetime, timezone
import time
from ..core.db import get_db, row_to_dict
from ..core.config import API_KEY

router = APIRouter(prefix="/tintuc", tags=["tintuc"])

# ============================================================
# Pydantic models
# ============================================================
class PostBase(BaseModel):
    title: str = Field(..., max_length=200)
    content: str = Field(..., max_length=10000)
    image_url: str | None = None
    source_url: str | None = None
    category: str = "Tin tức"
    external_id: str | None = None  # ID từ nguồn (Facebook post ID)
    source: str = "n8n"

class PostCreate(PostBase):
    pass

class PostOut(PostBase):
    id: int
    published_at: str
    created_at: str
    is_published: int

# ============================================================
# Auth middleware — kiểm tra API_KEY header
# ============================================================
def verify_n8n_key(x_api_key: str | None = Header(default=None, alias="API_KEY")):
    """Timing-safe so sánh API key, tránh timing attack."""
    import hmac
    if not x_api_key or not hmac.compare_digest(x_api_key, API_KEY):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API_KEY",
        )

# Rate limiter — 10 posts/minute per IP
_n8n_rate_log: dict[str, list[float]] = {}

def rate_limit_n8n(ip: str, max_reqs: int = 10, window_sec: int = 60):
    now = time.time()
    log = _n8n_rate_log.get(ip, [])
    # Xóa entries cũ
    log = [t for t in log if now - t < window_sec]
    if len(log) >= max_reqs:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit: max {max_reqs}/minute",
            headers={"Retry-After": str(int(window_sec - (log[0] and now - log[0] or window_sec)))},
        )
    log.append(now)
    _n8n_rate_log[ip] = log

# ============================================================
# POST /tintuc/n8n — n8n bot đăng bài mới
# ============================================================
@router.post("/n8n", status_code=status.HTTP_201_CREATED, dependencies=[Depends(verify_n8n_key)])
def n8n_post(
    payload: PostCreate,
    request_ip: str = Header(default=None, alias="X-Real-IP"),
):
    """n8n bot gửi POST tới API này để tạo bài viết tin tức mới.
    Auth: API_KEY header (timing-safe compare).
    Rate limit: 10 posts/minute per IP."""
    # Rate limit
    client_ip = request_ip or "unknown"
    rate_limit_n8n(client_ip)

    now = datetime.now(timezone.utc).isoformat()

    with get_db() as db:
        # Nếu external_id tồn tại rồi → skip (idempotent)
        if payload.external_id:
            exists = db.execute(
                "SELECT id FROM tintuc_post WHERE external_id = ?",
                (payload.external_id,)
            ).fetchone()
            if exists:
                return {"id": exists["id"], "message": "Post already exists (idempotent skip)"}

        cur = db.execute(
            """
            INSERT INTO tintuc_post (title, content, image_url, source_url,
                                     category, external_id, source,
                                     published_at, created_at, is_published)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
            """,
            (
                payload.title, payload.content, payload.image_url, payload.source_url,
                payload.category, payload.external_id, payload.source,
                now, now,
            ),
        )
        post_id = cur.lastrowid
        return {"id": post_id, "message": "Post created successfully"}

# ============================================================
# GET /tintuc — public list (có phân trang)
# ============================================================
@router.get("/", response_model=List[PostOut])
def list_posts(
    limit: int = Query(default=20, le=50),
    offset: int = Query(default=0, ge=0),
):
    """Public API — list bài viết tin tức mới nhất (chỉ published)."""
    with get_db() as db:
        rows = db.execute(
            """
            SELECT * FROM tintuc_post
            WHERE is_published = 1
            ORDER BY published_at DESC
            LIMIT ? OFFSET ?
            """,
            (limit, offset),
        ).fetchall()
        return [row_to_dict(r) for r in rows]

# ============================================================
# GET /tintuc/{id} — chi tiết bài viết
# ============================================================
@router.get("/{post_id}", response_model=PostOut)
def get_post(post_id: int):
    """Public API — chi tiết bài viết theo ID."""
    with get_db() as db:
        row = db.execute(
            "SELECT * FROM tintuc_post WHERE id = ? AND is_published = 1",
            (post_id,)
        ).fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Post not found",
            )
        return row_to_dict(row)
