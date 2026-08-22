"""Router upload + feed cho ảnh / video / post."""
import time
import json
import re
import requests
from fastapi import APIRouter, Depends, UploadFile, Form, Depends, HTTPException, Response, Request
from pydantic import BaseModel

from ..core.db import get_db, row_to_dict
from ..services.auth import get_current_user
from ..services import drive

router = APIRouter(tags=["media"])


def _now() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%S")


def _get_fingerprint(request: Request) -> str:
    """Lấy anonymous fingerprint từ header X-Fingerprint (đặt bởi frontend)."""
    return (request.headers.get("x-fingerprint") or "").strip()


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


@router.get("/public-feed/{album}")
def public_feed(album: str):
    """Feed công khai — chỉ trả item visibility='public'. Dùng cho trang Ký Ức (không cần đăng nhập)."""
    if album not in ("ky_yeu", "ky_uc"):
        return {"error": "album không hợp lệ"}
    out = {"photo": [], "video": [], "post": []}
    with get_db() as db:
        for table, ts_col in (("photo", "uploaded_at"), ("video", "uploaded_at"), ("post", "created_at")):
            rows = db.execute(
                f"SELECT * FROM {table} WHERE album = ? AND visibility = 'public' ORDER BY {ts_col} DESC",
                (album,),
            ).fetchall()
            for r in rows:
                out[table].append(dict(r))
    return out


@router.get("/kyuc-gallery")
def kyuc_gallery():
    """Trả gallery Ký Ức — load từ folder Google Drive công khai (KY_UC_DRIVE_FOLDER_ID).
    Cache file info trong DB để like/share hoạt động. Cập nhật nếu file mới."""
    from ..core.config import KY_UC_DRIVE_FOLDER_ID
    if not KY_UC_DRIVE_FOLDER_ID:
        return {"items": [], "error": "Chưa cấu hình KY_UC_DRIVE_FOLDER_ID"}

    items: list[dict] = []
    try:
        files = drive.list_folder_images(KY_UC_DRIVE_FOLDER_ID)
    except Exception as e:
        return {"items": [], "error": str(e)}

    with get_db() as db:
        for f in files:
            fid = f["id"]
            name = f.get("name", "")
            mime = f.get("mimeType", "")
            desc = f.get("description", "") or ""
            created = f.get("createdTime", "")
            db.execute(
                """INSERT INTO kyuc_item (drive_file_id, file_name, mime_type, description, created_at)
                   VALUES (?, ?, ?, ?, ?)
                   ON CONFLICT(drive_file_id) DO UPDATE SET
                       file_name=excluded.file_name,
                       mime_type=excluded.mime_type""",
                (fid, name, mime, desc, created),
            )
        # Refresh list — only items present in Drive
        rows = db.execute(
            "SELECT * FROM kyuc_item WHERE drive_file_id IN ({})".format(
                ",".join(["?"] * len(files))
            ),
            [f["id"] for f in files],
        ).fetchall() if files else []
        for r in rows:
            d = dict(r)
            fid = d["drive_file_id"]
            is_image = (d.get("mime_type") or "").startswith("image/")
            if is_image:
                d["thumbnail_url"] = f"https://drive.google.com/thumbnail?id={fid}&sz=w600"
                d["full_url"] = f"https://drive.google.com/thumbnail?id={fid}&sz=w1600"
                d["view_url"] = d["thumbnail_url"]
            else:
                d["thumbnail_url"] = f"https://drive.google.com/file/d/{fid}/preview"
                d["full_url"] = d["thumbnail_url"]
                d["view_url"] = d["thumbnail_url"]
            d["drive_url"] = f"https://drive.google.com/file/d/{fid}/view"
            d["type"] = "video" if (d.get("mime_type") or "").startswith("video/") else "photo"
            d["comment_count"] = d.get("comment_count") or 0
            items.append(d)
    return {"items": items}


@router.get("/kyuc-collections")
def kyuc_collections():
    """Trả danh sách collection (sub-folder) trong KY_UC_DRIVE_FOLDER_ID + thumbnail đầu tiên.
    Mỗi collection fetch ảnh song song để giảm latency."""
    from concurrent.futures import ThreadPoolExecutor
    from ..core.config import KY_UC_DRIVE_FOLDER_ID
    if not KY_UC_DRIVE_FOLDER_ID:
        return {"collections": [], "loose_count": 0, "error": "Chưa cấu hình KY_UC_DRIVE_FOLDER_ID"}
    try:
        children = drive.list_folder_children(KY_UC_DRIVE_FOLDER_ID)
    except Exception as e:
        return {"collections": [], "loose_count": 0, "error": str(e)}

    def _fetch_one(c: dict) -> dict:
        try:
            imgs = drive.list_folder_images(c["id"])
            thumb_ids = [im["id"] for im in imgs[:4]]
        except Exception:
            imgs, thumb_ids = [], []
        return {
            "id": c["id"],
            "name": c.get("name", ""),
            "created_at": c.get("createdTime", ""),
            "image_count": len(imgs),
            "thumbnails": [f"https://drive.google.com/thumbnail?id={tid}&sz=w400" for tid in thumb_ids],
        }

    # Song song fetch ảnh cho mỗi collection
    with ThreadPoolExecutor(max_workers=min(8, max(1, len(children)))) as pool:
        collections = list(pool.map(_fetch_one, children))
    # Sort mới nhất trước
    collections.sort(key=lambda x: x.get("created_at", "") or "", reverse=True)

    # Ảnh lẻ (nằm thẳng ở root)
    try:
        loose_files = drive.list_folder_images(KY_UC_DRIVE_FOLDER_ID)
    except Exception:
        loose_files = []

    return {"collections": collections, "loose_count": len(loose_files)}


@router.get("/kyuc-collection/{collection_id}")
def kyuc_collection_items(collection_id: str):
    """Trả tất cả ảnh trong 1 collection (sub-folder)."""
    try:
        files = drive.list_folder_images(collection_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))

    items = []
    with get_db() as db:
        for f in files:
            fid = f["id"]
            name = f.get("name", "")
            mime = f.get("mimeType", "")
            desc = f.get("description", "") or ""
            created = f.get("createdTime", "")
            db.execute(
                """INSERT INTO kyuc_item (drive_file_id, file_name, mime_type, description, created_at)
                   VALUES (?, ?, ?, ?, ?)
                   ON CONFLICT(drive_file_id) DO UPDATE SET
                       file_name=excluded.file_name,
                       mime_type=excluded.mime_type""",
                (fid, name, mime, desc, created),
            )
        if files:
            rows = db.execute(
                "SELECT * FROM kyuc_item WHERE drive_file_id IN ({})".format(
                    ",".join(["?"] * len(files))
                ),
                [f["id"] for f in files],
            ).fetchall()
            for r in rows:
                d = dict(r)
                fid = d["drive_file_id"]
                is_image = (d.get("mime_type") or "").startswith("image/")
                if is_image:
                    d["thumbnail_url"] = f"https://drive.google.com/thumbnail?id={fid}&sz=w600"
                    d["full_url"] = f"https://drive.google.com/thumbnail?id={fid}&sz=w1600"
                    d["view_url"] = d["thumbnail_url"]
                else:
                    d["thumbnail_url"] = f"https://drive.google.com/file/d/{fid}/preview"
                    d["full_url"] = d["thumbnail_url"]
                    d["view_url"] = d["thumbnail_url"]
                d["drive_url"] = f"https://drive.google.com/file/d/{fid}/view"
                d["type"] = "video" if (d.get("mime_type") or "").startswith("video/") else "photo"
                d["comment_count"] = d.get("comment_count") or 0
                items.append(d)
    return {"items": items, "collection_id": collection_id}


class CreateCollectionIn(BaseModel):
    name: str


@router.post("/kyuc-create-collection")
def kyuc_create_collection(body: CreateCollectionIn,
                            user: dict = Depends(get_current_user)):
    """Tạo sub-folder (collection) mới trong KY_UC_DRIVE_FOLDER_ID."""
    from ..core.config import KY_UC_DRIVE_FOLDER_ID
    if not KY_UC_DRIVE_FOLDER_ID:
        raise HTTPException(status_code=500, detail="Chưa cấu hình KY_UC_DRIVE_FOLDER_ID")
    name = (body.name or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Tên collection trống")
    if len(name) > 80:
        raise HTTPException(status_code=400, detail="Tên quá dài (tối đa 80 ký tự)")
    # Disallow path separators
    if any(ch in name for ch in r'\\/:*?"<>|'):
        raise HTTPException(status_code=400, detail="Tên chứa ký tự không hợp lệ")
    try:
        # Trả folder ID nếu đã tồn tại (idempotent)
        existing = drive.find_folder_by_name(KY_UC_DRIVE_FOLDER_ID, name)
        if existing:
            return {"id": existing, "name": name, "existed": True}
        new_id = drive.get_or_create_folder(KY_UC_DRIVE_FOLDER_ID, name)
        # Invalidate list cache để /kyuc-collections thấy folder mới ngay
        drive.clear_list_cache()
        return {"id": new_id, "name": name, "existed": False}
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/kyuc-upload")
async def kyuc_upload(
    file: UploadFile,
    description: str | None = Form(None),
    collection_id: str | None = Form(None),
    user: dict = Depends(get_current_user),
):
    """Upload ảnh lên thư mục Ký ức chung (KY_UC_DRIVE_FOLDER_ID).
    Nếu collection_id được truyền → upload vào sub-folder đó (collection).
    """
    from ..core.config import KY_UC_DRIVE_FOLDER_ID
    if not KY_UC_DRIVE_FOLDER_ID:
        raise HTTPException(status_code=500, detail="Chưa cấu hình KY_UC_DRIVE_FOLDER_ID")
    target_folder = collection_id or KY_UC_DRIVE_FOLDER_ID
    info = drive.upload_file(
        target_folder, file.filename or "photo",
        file.content_type or "image/jpeg", file.file,
    )
    if description:
        try:
            drive.get_service().files().update(
                fileId=info["drive_file_id"],
                body={"description": description},
                fields="id",
            ).execute()
        except Exception:
            pass
    fid = info["drive_file_id"]
    is_video = (info["mime_type"] or "").startswith("video/")
    # Cache ban đầu trong kyuc_item để like/share ngay
    with get_db() as db:
        db.execute(
            """INSERT INTO kyuc_item (drive_file_id, file_name, mime_type, description, created_at, like_count, share_count)
               VALUES (?, ?, ?, ?, ?, 0, 0)
               ON CONFLICT(drive_file_id) DO UPDATE SET
                 file_name=excluded.file_name, description=excluded.description""",
            (fid, file.filename, info["mime_type"], description or "", _now()),
        )
    # Invalidate Drive list cache để /kyuc-collections thấy ảnh mới ngay
    drive.clear_list_cache()
    return {
        "id": fid,
        "view_url": drive.view_url_for(fid, is_video),
        "collection_id": collection_id,
    }


@router.get("/kyuc-comments/{file_id}")
def kyuc_list_comments(file_id: str, request: Request):
    """Trả comment public cho 1 ảnh Ký Ức — join user để lấy tên hiển thị."""
    fp = _get_fingerprint(request)
    with get_db() as db:
        rows = db.execute(
            """SELECT c.id, c.drive_file_id, c.user_id, c.content, c.created_at, c.like_count,
                      u.name AS user_name, u.nickname AS user_nickname
               FROM kyuc_comment c
               LEFT JOIN user u ON u.id = c.user_id
               WHERE c.drive_file_id = ? AND c.is_deleted = 0
               ORDER BY c.created_at ASC, c.id ASC""",
            (file_id,),
        ).fetchall()
        liked_ids = set()
        if fp and rows:
            ids = [r["id"] for r in rows]
            placeholders = ",".join("?" for _ in ids)
            for lr in db.execute(
                f"SELECT comment_id FROM kyuc_comment_like WHERE fingerprint = ? AND comment_id IN ({placeholders})",
                [fp, *ids],
            ).fetchall():
                liked_ids.add(lr["comment_id"])
    comments = []
    for r in rows:
        d = dict(r)
        d["user_name"] = d.get("user_name") or "Thành viên"
        d.pop("user_nickname", None)
        d["like_count"] = d.get("like_count") or 0
        d["liked"] = d["id"] in liked_ids
        comments.append(d)
    return {"comments": comments}


class KyucCommentIn(BaseModel):
    content: str


@router.post("/kyuc-comments/{file_id}")
def kyuc_add_comment(file_id: str, body: KyucCommentIn,
                     user: dict = Depends(get_current_user)):
    """Thêm comment — yêu cầu đăng nhập."""
    text = (body.content or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Nội dung trống")
    if len(text) > 1000:
        raise HTTPException(status_code=400, detail="Nội dung quá dài (tối đa 1000 ký tự)")
    now = _now()
    with get_db() as db:
        item = db.execute(
            "SELECT id FROM kyuc_item WHERE drive_file_id = ?", (file_id,),
        ).fetchone()
        if item is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy ảnh")
        cur = db.execute(
            """INSERT INTO kyuc_comment (drive_file_id, user_id, content, created_at)
               VALUES (?, ?, ?, ?)""",
            (file_id, user["id"], text, now),
        )
        new_id = cur.lastrowid
        db.execute(
            "UPDATE kyuc_item SET comment_count = COALESCE(comment_count, 0) + 1 "
            "WHERE id = ?",
            (item["id"],),
        )
        row = db.execute(
            """SELECT c.id, c.drive_file_id, c.user_id, c.content, c.created_at,
                      u.name AS user_name
               FROM kyuc_comment c
               LEFT JOIN user u ON u.id = c.user_id
               WHERE c.id = ?""",
            (new_id,),
        ).fetchone()
        comment = dict(row)
        comment["user_name"] = comment.get("user_name") or "Thành viên"
        count_row = db.execute(
            "SELECT comment_count FROM kyuc_item WHERE id = ?", (item["id"],),
        ).fetchone()
        comment_count = count_row["comment_count"] if count_row else 0
    return {"comment": comment, "comment_count": comment_count}


@router.post("/kyuc-comment-toggle-like/{comment_id}")
def kyuc_comment_toggle_like(comment_id: int, request: Request):
    """Toggle like cho 1 comment Ký Ức — dùng anonymous fingerprint."""
    fp = _get_fingerprint(request)
    if not fp:
        raise HTTPException(status_code=400, detail="Thiếu fingerprint")
    with get_db() as db:
        row = db.execute(
            "SELECT id, like_count FROM kyuc_comment WHERE id = ? AND is_deleted = 0",
            (comment_id,),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy comment")
        existing = db.execute(
            "SELECT id FROM kyuc_comment_like WHERE comment_id = ? AND fingerprint = ?",
            (comment_id, fp),
        ).fetchone()
        if existing:
            db.execute("DELETE FROM kyuc_comment_like WHERE id = ?", (existing["id"],))
            new_count = max(0, (row["like_count"] or 0) - 1)
            liked = False
        else:
            db.execute(
                "INSERT INTO kyuc_comment_like (comment_id, fingerprint) VALUES (?, ?)",
                (comment_id, fp),
            )
            new_count = (row["like_count"] or 0) + 1
            liked = True
        db.execute("UPDATE kyuc_comment SET like_count = ? WHERE id = ?", (new_count, comment_id))
    return {"liked": liked, "like_count": new_count}


@router.post("/kyuc-toggle-like/{file_id}")
def kyuc_toggle_like(file_id: str, body: dict):
    fp = (body.get("fingerprint") or "").strip()
    if not fp:
        raise HTTPException(status_code=400, detail="Thiếu fingerprint")
    with get_db() as db:
        row = db.execute(
            "SELECT id, like_count FROM kyuc_item WHERE drive_file_id = ?",
            (file_id,),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy")
        existing = db.execute(
            "SELECT id FROM kyuc_like WHERE drive_file_id = ? AND fingerprint = ?",
            (file_id, fp),
        ).fetchone()
        if existing:
            db.execute("DELETE FROM kyuc_like WHERE id = ?", (existing["id"],))
            new_count = max(0, (row["like_count"] or 0) - 1)
            liked = False
        else:
            db.execute(
                "INSERT INTO kyuc_like (drive_file_id, fingerprint) VALUES (?, ?)",
                (file_id, fp),
            )
            new_count = (row["like_count"] or 0) + 1
            liked = True
        db.execute("UPDATE kyuc_item SET like_count = ? WHERE id = ?", (new_count, row["id"]))
    return {"liked": liked, "like_count": new_count}


@router.get("/kyuc-image/{file_id}")
def kyuc_image(file_id: str):
    """Proxy ảnh Drive qua backend, dùng thumbnail API để tải nhanh."""
    import requests as _req
    svc = drive.get_service()
    try:
        meta = svc.files().get(fileId=file_id, fields="mimeType,thumbnailLink").execute()
        mime = meta.get("mimeType", "image/jpeg")
        thumb = meta.get("thumbnailLink")
        data: bytes
        if thumb:
            # Drive thumbnail API supports =w800 để lấy ảnh tối đa 800px (rất nhẹ).
            url = thumb if "=w" in thumb else thumb + "=w800"
            r = _req.get(url, timeout=10)
            r.raise_for_status()
            data = r.content
            if len(data) < 5000:
                data = svc.files().get_media(fileId=file_id).execute()
        else:
            data = svc.files().get_media(fileId=file_id).execute()
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
    return Response(content=data, media_type=mime, headers={
        "Cache-Control": "public, max-age=86400",
        "Access-Control-Allow-Origin": "*",
    })


@router.post("/kyuc-share/{file_id}")
def kyuc_share(file_id: str):
    with get_db() as db:
        row = db.execute(
            "SELECT id, share_count FROM kyuc_item WHERE drive_file_id = ?",
            (file_id,),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy")
        new_count = (row["share_count"] or 0) + 1
        db.execute("UPDATE kyuc_item SET share_count = ? WHERE id = ?", (new_count, row["id"]))
    return {"share_count": new_count}


class KyucCaptionIn(BaseModel):
    caption: str


@router.post("/kyuc-caption/{file_id}")
def kyuc_edit_caption(
    file_id: str,
    body: KyucCaptionIn,
    user: dict = Depends(get_current_user),
):
    """Sửa caption cho 1 ảnh Ký Ức — tất cả thành viên đều có thể sửa."""
    new_caption = (body.caption or "").strip()[:200]
    now = _now()
    with get_db() as db:
        item = db.execute(
            "SELECT id FROM kyuc_item WHERE drive_file_id = ?",
            (file_id,),
        ).fetchone()
        if item is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy")
        db.execute(
            "UPDATE kyuc_item SET caption = ?, updated_at = ? WHERE drive_file_id = ?",
            (new_caption, now, file_id),
        )
    return {"caption": new_caption}


# ======================= KỶ YẾU =======================

@router.get("/kyyeu-compare-slider/{member_name}")
def kyyeu_compare_slider(member_name: str, user: dict = Depends(get_current_user)):
    """Trả ảnh Left/Right của slider (folder Slider) + caption/like/comment counts."""
    from ..core.config import KY_YEU_DRIVE_FOLDER_ID
    if not KY_YEU_DRIVE_FOLDER_ID:
        raise HTTPException(status_code=500, detail="Chưa cấu hình KY_YEU_DRIVE_FOLDER_ID")
    member_folder = drive.find_folder_by_name(KY_YEU_DRIVE_FOLDER_ID, member_name)
    if not member_folder:
        return {"left": None, "right": None, "caption": None, "like_count": 0, "comment_count": 0}
    slider_folder = drive.find_folder_by_name(member_folder, "Slider")
    left = None
    right = None
    if slider_folder:
        files = drive.list_folder_images(slider_folder)
        for f in files:
            name = f.get("name", "")
            if name.startswith("left-"):
                left = drive.view_url_for(f["id"], False)
            elif name.startswith("right-"):
                right = drive.view_url_for(f["id"], False)
    with get_db() as db:
        row = db.execute(
            "SELECT caption, like_count, comment_count FROM kyyeu_compare_meta WHERE member_name = ?",
            (member_name,),
        ).fetchone()
        d = dict(row) if row else {}
    return {
        "left": left,
        "right": right,
        "caption": d.get("caption"),
        "like_count": d.get("like_count") or 0,
        "comment_count": d.get("comment_count") or 0,
    }


class CompareCaptionIn(BaseModel):
    caption: str


@router.post("/kyyeu-compare-caption/{member_name}")
def kyyeu_compare_caption(
    member_name: str,
    body: CompareCaptionIn,
    user: dict = Depends(get_current_user),
):
    now = _now()
    cap = (body.caption or "").strip()[:200]
    with get_db() as db:
        db.execute(
            """INSERT INTO kyyeu_compare_meta (member_name, caption, like_count, comment_count, created_at, updated_at)
               VALUES (?, ?, 0, 0, ?, ?)
               ON CONFLICT(member_name) DO UPDATE SET caption=excluded.caption, updated_at=excluded.updated_at""",
            (member_name, cap, now, now),
        )
    return {"caption": cap}


@router.post("/kyyeu-compare-toggle-like/{member_name}")
def kyyeu_compare_like(member_name: str, body: dict):
    fp = (body.get("fingerprint") or "").strip()
    if not fp:
        raise HTTPException(status_code=400, detail="Thiếu fingerprint")
    # Dùng table kyy_like chung (drive_file_id = member_name, prefixed để tránh trùng)
    meta_key = f"kyyeu_compare_{member_name}"
    with get_db() as db:
        row = db.execute(
            "SELECT like_count FROM kyyeu_compare_meta WHERE member_name = ?",
            (member_name,),
        ).fetchone()
        if row is None:
            db.execute(
                """INSERT INTO kyyeu_compare_meta (member_name, caption, like_count, comment_count, created_at)
                   VALUES (?, '', 0, 0, ?)""",
                (member_name, _now()),
            )
            row = {"like_count": 0}
        existing = db.execute(
            "SELECT id FROM kyy_like WHERE drive_file_id = ? AND fingerprint = ?",
            (meta_key, fp),
        ).fetchone()
        if existing:
            db.execute("DELETE FROM kyy_like WHERE id = ?", (existing["id"],))
            new_count = max(0, (row["like_count"] or 0) - 1)
            liked = False
        else:
            db.execute(
                "INSERT INTO kyy_like (drive_file_id, fingerprint) VALUES (?, ?)",
                (meta_key, fp),
            )
            new_count = (row["like_count"] or 0) + 1
            liked = True
        db.execute(
            "UPDATE kyyeu_compare_meta SET like_count = ? WHERE member_name = ?",
            (new_count, member_name),
        )
    return {"liked": liked, "like_count": new_count}


@router.get("/kyyeu-compare-comments/{member_name}")
def kyyeu_compare_comments(member_name: str, request: Request):
    fp = _get_fingerprint(request)
    with get_db() as db:
        rows = db.execute(
            """SELECT c.id, c.user_id, c.content, c.created_at, c.like_count,
                      u.name AS user_name
               FROM kyyeu_compare_comment c
               LEFT JOIN user u ON u.id = c.user_id
               WHERE c.member_name = ?
               ORDER BY c.id ASC""",
            (member_name,),
        ).fetchall()
        liked_ids = set()
        if fp and rows:
            ids = [r["id"] for r in rows]
            placeholders = ",".join("?" for _ in ids)
            for lr in db.execute(
                f"SELECT comment_id FROM kyyeu_compare_comment_like WHERE fingerprint = ? AND comment_id IN ({placeholders})",
                [fp, *ids],
            ).fetchall():
                liked_ids.add(lr["comment_id"])
    comments = []
    for r in rows:
        d = dict(r)
        d["like_count"] = d.get("like_count") or 0
        d["liked"] = d["id"] in liked_ids
        comments.append(d)
    return {"comments": comments}


class CompareCommentIn(BaseModel):
    content: str


@router.post("/kyyeu-compare-comments/{member_name}")
def kyyeu_compare_add_comment(
    member_name: str,
    body: CompareCommentIn,
    user: dict = Depends(get_current_user),
):
    text = (body.content or "").strip()
    if not text or len(text) > 1000:
        raise HTTPException(status_code=400, detail="Nội dung trống hoặc quá dài")
    now = _now()
    with get_db() as db:
        cur = db.execute(
            """INSERT INTO kyyeu_compare_comment (member_name, user_id, content, created_at)
               VALUES (?, ?, ?, ?)""",
            (member_name, user["id"], text, now),
        )
        db.execute(
            "UPDATE kyyeu_compare_meta SET comment_count = COALESCE(comment_count, 0) + 1 WHERE member_name = ?",
            (member_name,),
        )
        row = db.execute(
            """SELECT c.id, c.user_id, c.content, c.created_at, u.name AS user_name
               FROM kyyeu_compare_comment c
               LEFT JOIN user u ON u.id = c.user_id
               WHERE c.id = ?""",
            (cur.lastrowid,),
        ).fetchone()
        count_row = db.execute(
            "SELECT comment_count FROM kyyeu_compare_meta WHERE member_name = ?",
            (member_name,),
        ).fetchone()
    comment = dict(row)
    return {"comment": comment, "comment_count": count_row["comment_count"] if count_row else 0}


@router.post("/kyyeu-compare-comment-toggle-like/{comment_id}")
def kyyeu_compare_comment_toggle_like(comment_id: int, request: Request):
    """Toggle like cho 1 comment Kỷ Yếu Compare Slider — dùng anonymous fingerprint."""
    fp = _get_fingerprint(request)
    if not fp:
        raise HTTPException(status_code=400, detail="Thiếu fingerprint")
    with get_db() as db:
        row = db.execute(
            "SELECT id, like_count FROM kyyeu_compare_comment WHERE id = ?",
            (comment_id,),
        ).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy comment")
        existing = db.execute(
            "SELECT id FROM kyyeu_compare_comment_like WHERE comment_id = ? AND fingerprint = ?",
            (comment_id, fp),
        ).fetchone()
        if existing:
            db.execute("DELETE FROM kyyeu_compare_comment_like WHERE id = ?", (existing["id"],))
            new_count = max(0, (row["like_count"] or 0) - 1)
            liked = False
        else:
            db.execute(
                "INSERT INTO kyyeu_compare_comment_like (comment_id, fingerprint) VALUES (?, ?)",
                (comment_id, fp),
            )
            new_count = (row["like_count"] or 0) + 1
            liked = True
        db.execute("UPDATE kyyeu_compare_comment SET like_count = ? WHERE id = ?", (new_count, comment_id))
    return {"liked": liked, "like_count": new_count}


@router.get("/kyyeu-all-slider-thumbnails")
def kyyeu_all_slider_thumbnails(user: dict = Depends(get_current_user)):
    """Trả thumbnails slider của tất cả 44 thành viên — dùng cho Part 2 gallery grid."""
    from ..core.config import KY_YEU_DRIVE_FOLDER_ID
    if not KY_YEU_DRIVE_FOLDER_ID:
        return {"thumbnails": []}
    folders = drive.list_folder_children(KY_YEU_DRIVE_FOLDER_ID)
    thumbs = []
    for f in folders:
        member_name = f["name"]
        slider_id = drive.find_folder_by_name(f["id"], "Slider")
        thumb_url = None
        if slider_id:
            files = drive.list_folder_images(slider_id)
            if files:
                thumb = drive.view_url_for(files[0]["id"], False)
                thumb_url = thumb
        thumbs.append({
            "member_name": member_name,
            "folder_id": f["id"],
            "slider_url": thumb_url,
        })
    return {"thumbnails": thumbs}


@router.post("/kyyeu-compare-upload/{side}")
async def kyyeu_compare_upload(
    side: str,
    file: UploadFile,
    user: dict = Depends(get_current_user),
):
    """Upload ảnh Left/Right vào folder Kỷ yếu/{user name}/Slider/.
    Tên file: {side}-{user name}-{ts}.jpg. Upload mới sẽ đè ảnh cũ cùng side."""
    from ..core.config import KY_YEU_DRIVE_FOLDER_ID
    if side not in ("left", "right"):
        raise HTTPException(status_code=400, detail="side phải là left hoặc right")
    if not KY_YEU_DRIVE_FOLDER_ID:
        raise HTTPException(status_code=500, detail="Chưa cấu hình KY_YEU_DRIVE_FOLDER_ID")
    member_folder = drive.find_folder_by_name(KY_YEU_DRIVE_FOLDER_ID, user["name"])
    if not member_folder:
        member_folder = drive.get_or_create_folder(KY_YEU_DRIVE_FOLDER_ID, user["name"])
    slider_folder = drive.find_folder_by_name(member_folder, "Slider")
    if not slider_folder:
        slider_folder = drive.get_or_create_folder(member_folder, "Slider")
    # Xoá ảnh cũ cùng side
    svc = drive.get_service()
    old_files = svc.files().list(
        q=f"'{slider_folder}' in parents and trashed = false and "
          f"(mimeType contains 'image/')",
        fields="files(id,name)",
        pageSize=50,
    ).execute().get("files", [])
    for f in old_files:
        if f.get("name", "").startswith(f"{side}-"):
            try:
                svc.files().delete(fileId=f["id"]).execute()
            except Exception:
                pass
    # Upload mới — tên file kèm user để phân biệt
    safe_user = re.sub(r'[\\/:*?"<>|]+', "", user["name"]).replace(" ", "_")
    ts = int(time.time())
    new_name = f"{side}-{safe_user}-{ts}.jpg"
    info = drive.upload_file(
        slider_folder, new_name,
        file.content_type or "image/jpeg", file.file,
    )
    return {
        "id": info["drive_file_id"],
        "side": side,
        "view_url": drive.view_url_for(info["drive_file_id"], False),
    }


@router.get("/kyyeu-gallery/{member_name}")
def kyyeu_gallery(member_name: str, user: dict = Depends(get_current_user)):
    """Trả gallery ảnh cá nhân (phần 2) — tất cả ảnh trong folder member (trừ Compare Slider)."""
    from ..core.config import KY_YEU_DRIVE_FOLDER_ID
    if not KY_YEU_DRIVE_FOLDER_ID:
        raise HTTPException(status_code=500, detail="Chưa cấu hình KY_YEU_DRIVE_FOLDER_ID")
    member_folder = drive.find_folder_by_name(KY_YEU_DRIVE_FOLDER_ID, member_name)
    if not member_folder:
        return {"items": [], "error": f"Không tìm thấy folder: {member_name}"}
    compare_folder = drive.find_folder_by_name(member_folder, "Compare Slider")
    all_files = drive.list_folder_images(member_folder)
    compare_ids = set()
    if compare_folder:
        compare_files = drive.list_folder_images(compare_folder)
        compare_ids = {f["id"] for f in compare_files}

    # Load existing caption / like_count / share_count from kyy_item
    with get_db() as db:
        existing = {
            r["drive_file_id"]: dict(r)
            for r in db.execute(
                "SELECT drive_file_id, caption, like_count, share_count FROM kyy_item"
            ).fetchall()
        }

    items = []
    for f in all_files:
        if f["id"] in compare_ids:
            continue
        fid = f["id"]
        is_video = (f.get("mimeType") or "").startswith("video/")
        rec = existing.get(fid, {})
        items.append({
            "drive_file_id": fid,
            "file_name": f.get("name", ""),
            "mime_type": f.get("mimeType", ""),
            "description": f.get("description", "") or "",
            "caption": rec.get("caption"),
            "like_count": rec.get("like_count") or 0,
            "share_count": rec.get("share_count") or 0,
            "view_url": drive.view_url_for(fid, is_video),
            "type": "video" if is_video else "photo",
        })
    return {"items": items}


class KyyeuCaptionIn(BaseModel):
    caption: str


@router.post("/kyyeu-caption/{file_id}")
def kyyeu_edit_caption(
    file_id: str,
    body: KyyeuCaptionIn,
    user: dict = Depends(get_current_user),
):
    """Sửa caption cho 1 ảnh trong Kỷ Yếu. Tất cả thành viên đều có thể sửa. Lưu lịch sử."""
    new_caption = (body.caption or "").strip()[:200]
    now = _now()
    with get_db() as db:
        # Lấy member_name của folder chứa file này (nếu có)
        owner = db.execute(
            "SELECT member_name, caption FROM kyy_item WHERE drive_file_id = ?",
            (file_id,),
        ).fetchone()
        old_caption = owner["caption"] if owner else None
        if owner:
            db.execute(
                "UPDATE kyy_item SET caption = ?, updated_at = ? WHERE drive_file_id = ?",
                (new_caption, now, file_id),
            )
        else:
            # Chưa có row trong kyy_item — tạo mới với member_name tạm = user hiện tại
            db.execute(
                """INSERT INTO kyy_item (member_id, member_name, drive_file_id, section, caption, created_at, updated_at)
                   VALUES (?, ?, ?, 'gallery', ?, ?, ?)""",
                (user["id"], user["name"], file_id, new_caption, now, now),
            )
        db.execute(
            """INSERT INTO kyy_caption_history (drive_file_id, user_id, user_name, old_caption, new_caption, created_at)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (file_id, user["id"], user["name"], old_caption, new_caption, now),
        )
    return {"caption": new_caption}


@router.get("/kyyeu-caption-history/{file_id}")
def kyyeu_caption_history(file_id: str, user: dict = Depends(get_current_user)):
    with get_db() as db:
        rows = db.execute(
            """SELECT id, user_name, old_caption, new_caption, created_at
               FROM kyy_caption_history
               WHERE drive_file_id = ?
               ORDER BY id DESC LIMIT 50""",
            (file_id,),
        ).fetchall()
    return {"history": [dict(r) for r in rows]}


@router.post("/kyyeu-toggle-like/{file_id}")
def kyyeu_toggle_like(
    file_id: str,
    body: dict,
    user: dict = Depends(get_current_user),
):
    fp = (body.get("fingerprint") or "").strip()
    if not fp:
        raise HTTPException(status_code=400, detail="Thiếu fingerprint")
    with get_db() as db:
        row = db.execute(
            "SELECT id, like_count FROM kyy_item WHERE drive_file_id = ?",
            (file_id,),
        ).fetchone()
        if row is None:
            db.execute(
                """INSERT INTO kyy_item (member_id, member_name, drive_file_id, section, like_count, created_at)
                   VALUES (?, ?, ?, 'gallery', 0, ?)""",
                (user["id"], user["name"], file_id, _now()),
            )
            row_id = db.execute(
                "SELECT id FROM kyy_item WHERE drive_file_id = ?", (file_id,),
            ).fetchone()["id"]
        else:
            row_id = row["id"]
        existing = db.execute(
            "SELECT id FROM kyy_like WHERE drive_file_id = ? AND fingerprint = ?",
            (file_id, fp),
        ).fetchone()
        if existing:
            db.execute("DELETE FROM kyy_like WHERE id = ?", (existing["id"],))
            new_count = max(0, (row["like_count"] if row else 0) - 1)
            liked = False
        else:
            db.execute(
                "INSERT INTO kyy_like (drive_file_id, fingerprint) VALUES (?, ?)",
                (file_id, fp),
            )
            new_count = (row["like_count"] if row else 0) + 1
            liked = True
        db.execute(
            "UPDATE kyy_item SET like_count = ? WHERE drive_file_id = ?",
            (new_count, file_id),
        )
    return {"liked": liked, "like_count": new_count}


@router.post("/kyyeu-share/{file_id}")
def kyyeu_share(file_id: str, user: dict = Depends(get_current_user)):
    with get_db() as db:
        row = db.execute(
            "SELECT id, share_count FROM kyy_item WHERE drive_file_id = ?",
            (file_id,),
        ).fetchone()
        if row is None:
            db.execute(
                """INSERT INTO kyy_item (member_id, member_name, drive_file_id, section, share_count, created_at)
                   VALUES (?, ?, ?, 'gallery', 0, ?)""",
                (user["id"], user["name"], file_id, _now()),
            )
            new_count = 1
        else:
            new_count = (row["share_count"] or 0) + 1
            db.execute(
                "UPDATE kyy_item SET share_count = ? WHERE drive_file_id = ?",
                (new_count, file_id),
            )
    return {"share_count": new_count}


@router.post("/kyyeu-upload")
async def kyyeu_upload(
    file: UploadFile,
    description: str | None = Form(None),
    user: dict = Depends(get_current_user),
):
    """Upload ảnh cá nhân lên folder Drive của user (user chỉ được upload vào folder của chính mình)."""
    from ..core.config import KY_YEU_DRIVE_FOLDER_ID
    if not KY_YEU_DRIVE_FOLDER_ID:
        raise HTTPException(status_code=500, detail="Chưa cấu hình KY_YEU_DRIVE_FOLDER_ID")
    member_folder = drive.find_folder_by_name(KY_YEU_DRIVE_FOLDER_ID, user["name"])
    if not member_folder:
        member_folder = drive.get_or_create_folder(KY_YEU_DRIVE_FOLDER_ID, user["name"])
    info = drive.upload_file(
        member_folder, file.filename or "photo",
        file.content_type or "image/jpeg", file.file,
    )
    # Set description as file description on Drive (optional)
    if description:
        try:
            drive.get_service().files().update(
                fileId=info["drive_file_id"],
                body={"description": description},
                fields="id",
            ).execute()
        except Exception:
            pass
    fid = info["drive_file_id"]
    is_video = (info["mime_type"] or "").startswith("video/")
    return {
        "id": fid,
        "view_url": drive.view_url_for(fid, is_video),
    }


@router.get("/kyyeu-all-members")
def kyyeu_all_members(user: dict = Depends(get_current_user)):
    """Trả danh sách tên 44 thành viên có folder trong KY_YEU_DRIVE_FOLDER_ID."""
    from ..core.config import KY_YEU_DRIVE_FOLDER_ID
    if not KY_YEU_DRIVE_FOLDER_ID:
        return {"members": []}
    folders = drive.list_folder_children(KY_YEU_DRIVE_FOLDER_ID)
    member_names = [f["name"] for f in folders]
    return {"members": member_names}