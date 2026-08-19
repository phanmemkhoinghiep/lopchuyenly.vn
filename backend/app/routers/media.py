"""Router upload + feed cho ảnh / video / post."""
import time
import json
import re
from fastapi import APIRouter, Depends, UploadFile, Form, Depends
from pydantic import BaseModel

from ..core.db import get_db, row_to_dict
from ..services.auth import get_current_user
from ..services import drive

router = APIRouter(tags=["media"])


def _now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%S")


def _bump_last_upload(uid: int):
    now = _now()
    with get_db() as db:
        db.execute("UPDATE user SET last_upload_date = ? WHERE id = ?", (now, uid))


@router.post("/upload/photo")
async def upload_photo(
    file: UploadFile,
    album: str = Form(...),
    kind: str = Form("ca_nhan"),
    visibility: str = Form("members"),
    slot: str | None = Form(None),
    user: dict = Depends(get_current_user),
):
    """Upload ảnh trực tiếp (3.1) → Drive lớp/{Tên}/ky-yeu|ky-uc/[slot]."""
    if album not in ("ky_yeu", "ky_uc"):
        return {"error": "album phải là ky_yeu hoặc ky_uc"}
    folder_id = drive.resolve_upload_folder(user, album, slot, is_video=False)
    info = drive.upload_file(folder_id, file.filename or "photo", file.content_type or "image/jpeg", file.file)
    view_url = drive.view_url_for(info["drive_file_id"], is_video=False)
    with get_db() as db:
        cur = db.execute(
            """INSERT INTO photo (file_name, drive_file_id, drive_source, view_url,
               uploader_id, kind, album, slot, visibility, mime_type, file_size, uploaded_at)
               VALUES (?, ?, 'upload', ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (file.filename, info["drive_file_id"], view_url, user["id"], kind, album,
             slot, visibility, info["mime_type"], info["file_size"], _now()),
        )
        photo_id = cur.lastrowid
    _bump_last_upload(user["id"])
    return {"id": photo_id, "view_url": view_url}


@router.post("/upload/video")
async def upload_video(
    file: UploadFile,
    album: str = Form(...),
    kind: str = Form("ca_nhan"),
    visibility: str = Form("members"),
    description: str | None = Form(None),
    user: dict = Depends(get_current_user),
):
    """Upload video (3.1) → Drive lớp/{Tên}/videos/."""
    folder_id = drive.resolve_upload_folder(user, album, slot=None, is_video=True)
    info = drive.upload_file(folder_id, file.filename or "video", file.content_type or "video/mp4", file.file)
    view_url = drive.view_url_for(info["drive_file_id"], is_video=True)
    with get_db() as db:
        cur = db.execute(
            """INSERT INTO video (file_name, drive_file_id, drive_source, view_url,
               uploader_id, kind, album, visibility, mime_type, file_size, description, uploaded_at)
               VALUES (?, ?, 'upload', ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (file.filename, info["drive_file_id"], view_url, user["id"], kind, album,
             visibility, info["mime_type"], info["file_size"], description, _now()),
        )
        video_id = cur.lastrowid
    _bump_last_upload(user["id"])
    return {"id": video_id, "view_url": view_url}


class ShareLinkIn(BaseModel):
    url: str
    album: str
    kind: str = "ca_nhan"
    visibility: str = "members"
    slot: str | None = None
    description: str | None = None


@router.post("/share-link")
def share_link(body: ShareLinkIn, user: dict = Depends(get_current_user)):
    """3.2: lưu link share từ Drive cá nhân user (file phải ở chế độ công khai)."""
    file_id = drive.extract_file_id_from_share_url(body.url)
    if not file_id:
        return {"error": "Link Drive không hợp lệ"}
    if not drive.check_public_readable(file_id):
        return {"error": "File chưa ở chế độ 'Bất kỳ ai có link đều xem được'. Hãy set quyền trên Drive rồi thử lại."}
    is_video = "/video" in body.url.lower() or False  # mặc định coi là ảnh
    view_url = drive.view_url_for(file_id, is_video=is_video)
    table = "video" if is_video else "photo"
    with get_db() as db:
        cur = db.execute(
            f"""INSERT INTO {table} (file_name, drive_file_id, drive_source, share_url, view_url,
               uploader_id, kind, album, visibility, slot, description, uploaded_at)
               VALUES (?, ?, 'shared_link', ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (f"shared_{file_id}", file_id, body.url, view_url, user["id"], body.kind,
             body.album, body.visibility, body.slot, body.description, _now()),
        )
        item_id = cur.lastrowid
    return {"id": item_id, "view_url": view_url}


@router.get("/feed/{album}")
def feed(album: str, user: dict = Depends(get_current_user)):
    """Trả feed của mục kỷ yếu / ký ức. Visibility 'members' chỉ hiện cho user đã đăng nhập."""
    if album not in ("ky_yeu", "ky_uc"):
        return {"error": "album không hợp lệ"}
    out = {"photo": [], "video": [], "post": []}
    with get_db() as db:
        for table in ("photo", "video", "post"):
            rows = db.execute(
                f"SELECT * FROM {table} WHERE album = ? ORDER BY uploaded_at DESC",
                (album,),
            ).fetchall()
            for r in rows:
                d = dict(r)
                # ẩn item visibility=members khỏi người ngoài
                if d["visibility"] == "members" and not user.get("is_active"):
                    continue
                out[table].append(d)
    return out