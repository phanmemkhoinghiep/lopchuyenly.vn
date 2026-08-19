"""Google Drive qua OAuth user credentials — upload vào thư mục riêng của từng người.

Admin chạy /auth/admin-setup 1 lần để cấp refresh_token → lưu vào .env (DRIVE_REFRESH_TOKEN).
Mọi upload sau dùng token đó, file thuộc admin's Drive.

Cấu trúc trên Drive lớp:
  ROOT_FOLDER_ID/
    {Tên người gửi}/
      ky-yeu/   (past / now / face)
      ky-uc/
      videos/
"""
import re
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseUpload

from ..core.config import (
    GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET,
    DRIVE_REFRESH_TOKEN, DRIVE_ROOT_FOLDER_ID,
)

SCOPES = ["https://www.googleapis.com/auth/drive"]
ALBUM_DIRS = {"ky_yeu": "ky-yeu", "ky_uc": "ky-uc"}
SLOT_DIRS = {"past": "past", "now": "now", "face": "face"}

_service = None


def get_service():
    """Build Drive client từ refresh_token. Đọc lại env mỗi lần (sau admin-setup không cần restart)."""
    global _service
    if _service is None:
        token = DRIVE_REFRESH_TOKEN or ""
        if not token:
            raise RuntimeError(
                "Drive chưa được cấu hình. Admin cần chạy /auth/admin-setup 1 lần "
                "để cấp refresh_token."
            )
        creds = Credentials(
            token=None,
            refresh_token=token,
            token_uri="https://oauth2.googleapis.com/token",
            client_id=GOOGLE_CLIENT_ID,
            client_secret=GOOGLE_CLIENT_SECRET,
            scopes=SCOPES,
        )
        _service = build("drive", "v3", credentials=creds, cache_discovery=False)
    return _service


def reset_service_cache():
    """Gọi sau khi lưu refresh_token mới (admin-setup)."""
    global _service
    _service = None


def _sanitize(name: str) -> str:
    return re.sub(r'[\\/:*?"<>|]+', "", name).strip() or "khong-ten"


def _find_child(parent_id: str, name: str) -> str | None:
    svc = get_service()
    q = f"'{parent_id}' in parents and name = '{name}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
    res = svc.files().list(q=q, fields="files(id)", pageSize=1).execute()
    files = res.get("files", [])
    return files[0]["id"] if files else None


def _create_folder(parent_id: str, name: str) -> str:
    svc = get_service()
    meta = {
        "name": name,
        "mimeType": "application/vnd.google-apps.folder",
        "parents": [parent_id],
    }
    return svc.files().create(body=meta, fields="id").execute()["id"]


def get_or_create_folder(parent_id: str, name: str) -> str:
    return _find_child(parent_id, name) or _create_folder(parent_id, name)


def resolve_upload_folder(user: dict, album: str, slot: str | None, is_video: bool) -> str:
    """Trả về folder ID: ROOT/{Tên}/{album-dir}[/{slot}] hoặc ROOT/{Tên}/videos."""
    root = DRIVE_ROOT_FOLDER_ID
    person = user["drive_folder_id"] or get_or_create_folder(root, _sanitize(user["name"]))
    if is_video:
        return get_or_create_folder(person, "videos")
    album_dir = get_or_create_folder(person, ALBUM_DIRS[album])
    if album == "ky_yeu" and slot in SLOT_DIRS:
        return get_or_create_folder(album_dir, SLOT_DIRS[slot])
    return album_dir


def upload_file(folder_id: str, filename: str, mime_type: str, stream) -> dict:
    """Upload + set quyền 'bất kỳ ai có link đều xem được' (không dùng proxy)."""
    svc = get_service()
    media = MediaIoBaseUpload(stream, mimetype=mime_type, resumable=True, chunksize=10 * 1024 * 1024)
    meta = {"name": filename, "parents": [folder_id]}
    req = svc.files().create(body=meta, media_body=media, fields="id,size,mimeType")
    res = None
    while res is None:
        _, res = req.next_chunk()
    file_id = res["id"]
    svc.permissions().create(
        fileId=file_id,
        body={"type": "anyone", "role": "reader"},
        fields="id",
    ).execute()
    return {
        "drive_file_id": file_id,
        "file_size": int(res.get("size", 0)),
        "mime_type": res.get("mimeType", mime_type),
    }


def view_url_for(file_id: str, is_video: bool) -> str:
    if is_video:
        return f"https://drive.google.com/file/d/{file_id}/preview"
    return f"https://drive.google.com/thumbnail?id={file_id}&sz=w1000"


def extract_file_id_from_share_url(url: str) -> str | None:
    """3.2: lấy file_id từ link share (drive.google.com/file/d/{id}/... hoặc ?id={id})."""
    m = re.search(r"/file/d/([\w-]+)", url) or re.search(r"[?&]id=([\w-]+)", url)
    return m.group(1) if m else None


def check_public_readable(file_id: str) -> bool:
    """Verify link share đã ở chế độ public-view trước khi lưu."""
    svc = get_service()
    try:
        res = svc.permissions().list(
            fileId=file_id, fields="permissions(type,role)"
        ).execute()
    except Exception:
        return False
    return any(
        p.get("type") == "anyone" and p.get("role") in ("reader", "commenter", "writer")
        for p in res.get("permissions", [])
    )
