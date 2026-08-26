"""
Router quản lý tin tức — workflow duyệt tin:
  POST   /news/                — webhook tạo bài (status=pending, auth API_KEY)
  GET    /news/                — public list (chỉ approved+published)
  GET    /news/pending         — admin list tin chờ duyệt
  GET    /news/categories      — public list chuyên mục
  POST   /news/categories      — admin tạo chuyên mục
  GET    /news/{id}            — public chi tiết bài (chỉ approved+published)
  PATCH  /news/{id}            — admin sửa nội dung
  POST   /news/{id}/approve    — admin duyệt
  POST   /news/{id}/reject     — admin từ chối
  POST   /news/{id}/unpublish  — admin gỡ bài đã duyệt
  GET    /news/{id}/logs       — admin xem log moderation
"""
from fastapi import APIRouter, Depends, HTTPException, Header, Query, status
from typing import List, Optional
from pydantic import BaseModel, Field
from datetime import datetime, timezone
import time
import re

from ..core.db import get_db, row_to_dict
from ..core.config import API_KEY
from ..services.auth import get_current_user

router = APIRouter(prefix="/news", tags=["news"])


# ============================================================
# Helpers
# ============================================================
def _slugify(name: str) -> str:
    """Tạo slug từ name: 'Tin tức' -> 'tin-tuc'"""
    s = name.lower().strip()
    s = re.sub(r"[đĐ]", "d", s)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s


def _log_moderation(db, post_id: int, admin_id: Optional[int], admin_name: str,
                   action: str, field: Optional[str] = None,
                   old_value: Optional[str] = None, new_value: Optional[str] = None):
    """Insert log row. action in ('approve','reject','edit','pending_create','unpublish')."""
    now = datetime.now(timezone.utc).isoformat()
    db.execute(
        """INSERT INTO news_moderation_log
           (post_id, admin_id, admin_name, action, field, old_value, new_value, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        (post_id, admin_id, admin_name, action, field, old_value, new_value, now),
    )


def _utcnow() -> str:
    return datetime.now(timezone.utc).isoformat()


# ============================================================
# Pydantic models
# ============================================================
class PostBase(BaseModel):
    title: str = Field(..., max_length=200)
    content: str = Field(..., max_length=10000)
    image_url: Optional[str] = None
    source_url: Optional[str] = None
    category_id: Optional[int] = None  # FK → news_category.id


class PostCreate(PostBase):
    external_id: Optional[str] = None
    source: str = "webhook"


class PostOut(PostBase):
    id: int
    status: str
    is_published: int
    published_at: str
    created_at: str
    external_id: Optional[str] = None
    source: Optional[str] = None
    category_name: Optional[str] = None  # joined


class PostEdit(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    content: Optional[str] = Field(None, max_length=10000)
    image_url: Optional[str] = None
    source_url: Optional[str] = None
    category_id: Optional[int] = None


class CategoryBase(BaseModel):
    name: str = Field(..., max_length=80)


class CategoryOut(CategoryBase):
    id: int
    slug: str
    created_at: str


# ============================================================
# Webhook auth: API_KEY header (timing-safe)
# ============================================================
def verify_api_key(x_api_key: Optional[str] = Header(default=None, alias="API_KEY")):
    import hmac
    if not x_api_key or not hmac.compare_digest(x_api_key, API_KEY):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid API_KEY",
        )


# ============================================================
# Admin dependency: yêu cầu role=admin
# ============================================================
def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Yêu cầu quyền quản trị",
        )
    return user


# Rate limit cho webhook: 10 posts/minute per IP
_post_rate_log: dict[str, list[float]] = {}


def rate_limit_post(ip: str, max_reqs: int = 10, window_sec: int = 60):
    now = time.time()
    log = _post_rate_log.get(ip, [])
    log = [t for t in log if now - t < window_sec]
    if len(log) >= max_reqs:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Rate limit: max {max_reqs}/minute",
            headers={"Retry-After": str(window_sec)},
        )
    log.append(now)
    _post_rate_log[ip] = log


# ============================================================
# POST /news/ — webhook tạo bài mới (status=pending)
# ============================================================
@router.post("/", status_code=status.HTTP_201_CREATED, dependencies=[Depends(verify_api_key)])
def webhook_post(
    payload: PostCreate,
    request_ip: Optional[str] = Header(default=None, alias="X-Real-IP"),
):
    """External bot gửi POST tới endpoint này để tạo bài viết tin tức mới.
    Auth: API_KEY header. Mặc định status='pending' → cần admin duyệt trước khi public."""
    client_ip = request_ip or "unknown"
    rate_limit_post(client_ip)

    now = _utcnow()
    with get_db() as db:
        # Idempotency qua external_id
        if payload.external_id:
            exists = db.execute(
                "SELECT id FROM tintuc_post WHERE external_id = ?",
                (payload.external_id,),
            ).fetchone()
            if exists:
                return {"id": exists["id"], "message": "Post already exists (idempotent skip)"}

        # Nếu không có category_id → dùng 'Tin tức' default
        category_id = payload.category_id
        if category_id is None:
            row = db.execute(
                "SELECT id FROM news_category WHERE name = 'Tin tức' LIMIT 1"
            ).fetchone()
            if row:
                category_id = row["id"]

        cur = db.execute(
            """INSERT INTO tintuc_post
               (title, content, image_url, source_url, category_id, external_id, source,
                published_at, created_at, is_published, status, category)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending', (
                   SELECT name FROM news_category WHERE id = ?
               ))""",
            (
                payload.title, payload.content, payload.image_url, payload.source_url,
                category_id, payload.external_id, payload.source,
                now, now, category_id,
            ),
        )
        post_id = cur.lastrowid
        _log_moderation(db, post_id, admin_id=None, admin_name="webhook",
                        action="pending_create")
        return {"id": post_id, "message": "Post created (pending review)"}


# ============================================================
# GET /news/ — public list (chỉ approved + published)
# ============================================================
@router.get("/", response_model=List[PostOut])
def list_posts(
    limit: int = Query(default=20, le=50),
    offset: int = Query(default=0, ge=0),
    category: Optional[int] = Query(default=None),
):
    """Public API — list bài viết đã duyệt, mới nhất trước.
    Lọc theo category_id nếu truyền `?category=<id>`."""
    sql = """
        SELECT p.*, c.name AS category_name
        FROM tintuc_post p
        LEFT JOIN news_category c ON p.category_id = c.id
        WHERE p.status = 'approved' AND p.is_published = 1
    """
    params: list = []
    if category is not None:
        sql += " AND p.category_id = ?"
        params.append(category)
    sql += " ORDER BY p.published_at DESC LIMIT ? OFFSET ?"
    params.extend([limit, offset])
    with get_db() as db:
        rows = db.execute(sql, params).fetchall()
        return [row_to_dict(r) for r in rows]


# ============================================================
# GET /news/pending — admin list tin chờ duyệt
# ============================================================
@router.get("/pending", response_model=List[PostOut], dependencies=[Depends(require_admin)])
def list_pending_posts(
    limit: int = Query(default=50, le=100),
    offset: int = Query(default=0, ge=0),
):
    """Admin API — list bài viết status='pending', mới nhất trước."""
    with get_db() as db:
        rows = db.execute(
            """SELECT p.*, c.name AS category_name
               FROM tintuc_post p
               LEFT JOIN news_category c ON p.category_id = c.id
               WHERE p.status = 'pending'
               ORDER BY p.created_at DESC
               LIMIT ? OFFSET ?""",
            (limit, offset),
        ).fetchall()
        return [row_to_dict(r) for r in rows]


# ============================================================
# GET /news/categories — public list chuyên mục
# ============================================================
@router.get("/categories", response_model=List[CategoryOut])
def list_categories():
    """Public API — list tất cả chuyên mục, alpha."""
    with get_db() as db:
        rows = db.execute(
            "SELECT * FROM news_category ORDER BY id ASC"
        ).fetchall()
        return [row_to_dict(r) for r in rows]


# ============================================================
# POST /news/categories — admin tạo chuyên mục mới
# ============================================================
@router.post("/categories", response_model=CategoryOut, status_code=201,
             dependencies=[Depends(require_admin)])
def create_category(payload: CategoryBase):
    """Admin tạo chuyên mục mới. Slug auto-derived từ name nếu không truyền."""
    slug = _slugify(payload.name)
    now = _utcnow()
    with get_db() as db:
        # Check trùng
        existing = db.execute(
            "SELECT id FROM news_category WHERE name = ? OR slug = ?",
            (payload.name, slug),
        ).fetchone()
        if existing:
            raise HTTPException(409, "Chuyên mục đã tồn tại")
        cur = db.execute(
            "INSERT INTO news_category (name, slug, created_at) VALUES (?, ?, ?)",
            (payload.name, slug, now),
        )
        return row_to_dict(
            db.execute("SELECT * FROM news_category WHERE id = ?", (cur.lastrowid,)).fetchone()
        )


# ============================================================
# GET /news/{id} — public chi tiết (chỉ approved+published)
# ============================================================
@router.get("/{post_id}", response_model=PostOut)
def get_post(post_id: int):
    """Public API — chi tiết bài viết theo ID (chỉ approved+published)."""
    with get_db() as db:
        row = db.execute(
            """SELECT p.*, c.name AS category_name
               FROM tintuc_post p
               LEFT JOIN news_category c ON p.category_id = c.id
               WHERE p.id = ? AND p.status = 'approved' AND p.is_published = 1""",
            (post_id,),
        ).fetchone()
        if not row:
            raise HTTPException(404, "Post not found")
        return row_to_dict(row)


# ============================================================
# PATCH /news/{id} — admin sửa nội dung
# ============================================================
@router.patch("/{post_id}", response_model=PostOut, dependencies=[Depends(require_admin)])
def edit_post(post_id: int, payload: PostEdit, user: dict = Depends(require_admin)):
    """Admin sửa title/content/image_url/source_url/category_id. Mỗi thay đổi ghi log."""
    with get_db() as db:
        row = db.execute(
            """SELECT p.*, c.name AS category_name
               FROM tintuc_post p
               LEFT JOIN news_category c ON p.category_id = c.id
               WHERE p.id = ?""",
            (post_id,),
        ).fetchone()
        if not row:
            raise HTTPException(404, "Post not found")
        post = row_to_dict(row)

        # Track changes
        changes: list[tuple[str, str | None, str | None]] = []

        if payload.title is not None and payload.title != post["title"]:
            changes.append(("title", post["title"], payload.title))
        if payload.content is not None and payload.content != post["content"]:
            changes.append(("content", post["content"][:200], payload.content[:200]))
        if payload.image_url != post["image_url"]:  # explicit None allowed
            changes.append(("image_url", post["image_url"], payload.image_url))
        if payload.source_url != post["source_url"]:
            changes.append(("source_url", post["source_url"], payload.source_url))
        if payload.category_id is not None and payload.category_id != post["category_id"]:
            # Resolve category name cho log
            old_cat = db.execute(
                "SELECT name FROM news_category WHERE id = ?", (post["category_id"],)
            ).fetchone()
            new_cat = db.execute(
                "SELECT name FROM news_category WHERE id = ?", (payload.category_id,)
            ).fetchone()
            if not new_cat:
                raise HTTPException(400, "category_id không tồn tại")
            changes.append((
                "category_id",
                old_cat["name"] if old_cat else None,
                new_cat["name"],
            ))

        if not changes:
            return post  # Nothing to do

        # Build dynamic UPDATE
        sets = []
        params: list = []
        for field, old, new in changes:
            if field == "title":
                sets.append("title = ?"); params.append(new)
            elif field == "content":
                sets.append("content = ?"); params.append(new)
            elif field == "image_url":
                sets.append("image_url = ?"); params.append(new)
            elif field == "source_url":
                sets.append("source_url = ?"); params.append(new)
            elif field == "category_id":
                sets.append("category_id = ?"); params.append(payload.category_id)
                sets.append("category = ?"); params.append(new)

        params.append(post_id)
        db.execute(f"UPDATE tintuc_post SET {', '.join(sets)} WHERE id = ?", params)

        # Log mỗi thay đổi
        for field, old, new in changes:
            _log_moderation(
                db, post_id, user["id"], user["name"],
                action="edit", field=field, old_value=old, new_value=new,
            )

        # Return updated row
        updated = db.execute(
            """SELECT p.*, c.name AS category_name
               FROM tintuc_post p
               LEFT JOIN news_category c ON p.category_id = c.id
               WHERE p.id = ?""",
            (post_id,),
        ).fetchone()
        return row_to_dict(updated)


# ============================================================
# POST /news/{id}/approve — admin duyệt
# ============================================================
@router.post("/{post_id}/approve", response_model=PostOut, dependencies=[Depends(require_admin)])
def approve_post(post_id: int, user: dict = Depends(require_admin)):
    """Admin duyệt bài: status='approved', is_published=1, published_at=now()."""
    now = _utcnow()
    with get_db() as db:
        row = db.execute("SELECT * FROM tintuc_post WHERE id = ?", (post_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Post not found")
        if row["status"] == "approved":
            return row_to_dict(
                db.execute(
                    """SELECT p.*, c.name AS category_name FROM tintuc_post p
                       LEFT JOIN news_category c ON p.category_id = c.id WHERE p.id = ?""",
                    (post_id,),
                ).fetchone()
            )
        old_status = row["status"]
        db.execute(
            """UPDATE tintuc_post SET status='approved', is_published=1, published_at=? WHERE id=?""",
            (now, post_id),
        )
        _log_moderation(
            db, post_id, user["id"], user["name"],
            action="approve", field="status", old_value=old_status, new_value="approved",
        )
        updated = db.execute(
            """SELECT p.*, c.name AS category_name FROM tintuc_post p
               LEFT JOIN news_category c ON p.category_id = c.id WHERE p.id = ?""",
            (post_id,),
        ).fetchone()
        return row_to_dict(updated)


# ============================================================
# POST /news/{id}/reject — admin từ chối
# ============================================================
class RejectBody(BaseModel):
    reason: Optional[str] = None


@router.post("/{post_id}/reject", dependencies=[Depends(require_admin)])
def reject_post(post_id: int, payload: RejectBody = RejectBody(),
                user: dict = Depends(require_admin)):
    """Admin từ chối bài: status='rejected', is_published=0."""
    with get_db() as db:
        row = db.execute("SELECT status FROM tintuc_post WHERE id = ?", (post_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Post not found")
        old_status = row["status"]
        db.execute(
            """UPDATE tintuc_post SET status='rejected', is_published=0 WHERE id=?""",
            (post_id,),
        )
        _log_moderation(
            db, post_id, user["id"], user["name"],
            action="reject", field="status", old_value=old_status,
            new_value=payload.reason or "rejected",
        )
        return {"id": post_id, "status": "rejected"}


# ============================================================
# POST /news/{id}/unpublish — admin gỡ bài đã duyệt
# ============================================================
@router.post("/{post_id}/unpublish", dependencies=[Depends(require_admin)])
def unpublish_post(post_id: int, user: dict = Depends(require_admin)):
    """Admin gỡ bài đã duyệt khỏi public list (is_published=0, status giữ nguyên)."""
    with get_db() as db:
        row = db.execute("SELECT is_published FROM tintuc_post WHERE id = ?", (post_id,)).fetchone()
        if not row:
            raise HTTPException(404, "Post not found")
        db.execute(
            "UPDATE tintuc_post SET is_published=0 WHERE id = ?",
            (post_id,),
        )
        _log_moderation(
            db, post_id, user["id"], user["name"],
            action="unpublish", field="is_published",
            old_value=str(row["is_published"]), new_value="0",
        )
        return {"id": post_id, "is_published": 0}


# ============================================================
# GET /news/{id}/logs — admin xem log moderation
# ============================================================
@router.get("/{post_id}/logs", dependencies=[Depends(require_admin)])
def get_post_logs(post_id: int):
    """Admin xem log: ai làm gì lúc nào."""
    with get_db() as db:
        post = db.execute("SELECT id FROM tintuc_post WHERE id = ?", (post_id,)).fetchone()
        if not post:
            raise HTTPException(404, "Post not found")
        rows = db.execute(
            """SELECT id, admin_id, admin_name, action, field, old_value, new_value, created_at
               FROM news_moderation_log
               WHERE post_id = ?
               ORDER BY created_at DESC""",
            (post_id,),
        ).fetchall()
        return [row_to_dict(r) for r in rows]