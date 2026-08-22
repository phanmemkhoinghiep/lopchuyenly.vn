"""Like / comment — lưu dạng JSON trong từng bảng (giữ 4 bảng)."""
import time
import json
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from ..core.db import get_db
from ..services.auth import get_current_user

router = APIRouter(prefix="/interact", tags=["interact"])


def _now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%S")


def _apply(table: str, item_id: int, user_id: int, action: str):
    with get_db() as db:
        row = db.execute(f"SELECT likes, comments, like_count, comment_count FROM {table} WHERE id = ?",
                         (item_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy mục")
        likes = json.loads(row["likes"] or "[]")
        comments = json.loads(row["comments"] or "[]")
        if action == "like":
            if user_id in likes:
                likes.remove(user_id)
                delta = -1
            else:
                likes.append(user_id)
                delta = +1
            new_count = max(0, row["like_count"] + delta)
            db.execute(
                f"UPDATE {table} SET likes = ?, like_count = ? WHERE id = ?",
                (json.dumps(likes, ensure_ascii=False), new_count, item_id),
            )
            return {"liked": user_id in likes, "like_count": new_count}
        # comment
        from pydantic import Field
        # caller truyền content qua wrapper
        comments.append({"user_id": user_id, "content": action, "created_at": _now()})
        db.execute(
            f"UPDATE {table} SET comments = ?, comment_count = ? WHERE id = ?",
            (json.dumps(comments, ensure_ascii=False), row["comment_count"] + 1, item_id),
        )
        return {"comment_count": row["comment_count"] + 1}


@router.post("/like/{table}/{item_id}")
def toggle_like(table: str, item_id: int, user: dict = Depends(get_current_user)):
    if table not in ("photo", "video", "post"):
        raise HTTPException(status_code=400, detail="table không hợp lệ")
    return _apply(table, item_id, user["id"], "like")


class CommentIn(BaseModel):
    content: str


@router.post("/comment/{table}/{item_id}")
def add_comment(table: str, item_id: int, body: CommentIn,
                user: dict = Depends(get_current_user)):
    if table not in ("photo", "video", "post"):
        raise HTTPException(status_code=400, detail="table không hợp lệ")
    if not body.content.strip():
        raise HTTPException(status_code=400, detail="Nội dung trống")
    return _apply(table, item_id, user["id"], body.content.strip())


@router.post("/public-share/{table}/{item_id}")
def public_share(table: str, item_id: int):
    """Công khai — chỉ tăng share_count. Không yêu cầu đăng nhập (dùng cho trang Ký Ức)."""
    if table not in ("photo", "video", "post"):
        raise HTTPException(status_code=400, detail="table không hợp lệ")
    with get_db() as db:
        row = db.execute(f"SELECT share_count FROM {table} WHERE id = ?", (item_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy mục")
        new_count = (row["share_count"] or 0) + 1
        db.execute(f"UPDATE {table} SET share_count = ? WHERE id = ?", (new_count, item_id))
    return {"share_count": new_count}


@router.post("/public-like/{table}/{item_id}")
def public_like(table: str, item_id: int):
    """Công khai — like dùng cookie client (không cần đăng nhập). Dùng localStorage fingerprint."""
    if table not in ("photo", "video", "post"):
        raise HTTPException(status_code=400, detail="table không hợp lệ")
    with get_db() as db:
        row = db.execute(f"SELECT like_count FROM {table} WHERE id = ?", (item_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy mục")
        new_count = (row["like_count"] or 0) + 1
        db.execute(f"UPDATE {table} SET like_count = ? WHERE id = ?", (new_count, item_id))
    return {"like_count": new_count}


class PublicToggleLike(BaseModel):
    fingerprint: str


@router.post("/public-toggle-like/{table}/{item_id}")
def public_toggle_like(table: str, item_id: int, body: PublicToggleLike):
    """Công khai — toggle like theo fingerprint (không cần đăng nhập)."""
    if table not in ("photo", "video", "post"):
        raise HTTPException(status_code=400, detail="table không hợp lệ")
    fp = (body.fingerprint or "").strip()
    if not fp:
        raise HTTPException(status_code=400, detail="Thiếu fingerprint")
    with get_db() as db:
        row = db.execute(
            f"SELECT like_count, public_likes FROM {table} WHERE id = ?",
            (item_id,),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy mục")
        try:
            likes = json.loads(row["public_likes"] or "[]")
        except Exception:
            likes = []
        if fp in likes:
            likes.remove(fp)
            delta = -1
        else:
            likes.append(fp)
            delta = +1
        new_count = max(0, (row["like_count"] or 0) + delta)
        db.execute(
            f"UPDATE {table} SET public_likes = ?, like_count = ? WHERE id = ?",
            (json.dumps(likes, ensure_ascii=False), new_count, item_id),
        )
    return {"liked": fp in likes, "like_count": new_count}