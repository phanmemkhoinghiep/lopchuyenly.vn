"""Router xác thực Google OAuth + session JWT."""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import RedirectResponse, JSONResponse

from ..services.auth import (
    authorization_url, exchange_code, upsert_user, issue_token, get_current_user,
    admin_setup_url, exchange_admin_code, save_drive_refresh_token,
)

router = APIRouter(prefix="/auth", tags=["auth"])


@router.get("/url")
def get_auth_url():
    """FE gọi để lấy link consent Google, redirect user sang đó."""
    return {"url": authorization_url()}


@router.post("/login-by-email")
def login_by_email(payload: dict):
    """Login bằng email (đã được Firebase verify ở frontend).

    Flow: frontend Firebase popup → nhận user.email → gửi về đây →
    backend lookup trong DB → issue JWT.

    Cho phép guest: nếu email không trong 44 thành viên → trả về user
    có role='guest', is_active=0 (frontend sẽ render UI khách).
    """
    email = payload.get("email")
    name = payload.get("name", "")
    google_id = payload.get("google_id", "")
    avatar = payload.get("avatar", "")
    if not email:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Thiếu email")
    import time as _time
    now = _time.strftime("%Y-%m-%dT%H:%M:%S")
    from ..core.db import get_db, row_to_dict
    with get_db() as db:
        row = db.execute(
            "SELECT * FROM user WHERE gmail = ?", (email,)
        ).fetchone()
        if row is not None:
            user = row_to_dict(row)
            # Member: bình thường. Guest đã tồn tại (is_active=0) → reject.
            if user["role"] == "guest":
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Tài khoản khách không thể truy cập.",
                )
            if not user["is_active"]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Tài khoản không hoạt động.",
                )
        else:
            # Tạo guest user
            cur = db.execute(
                """INSERT INTO user (name, email, google_id, avatar_url, nickname, role, is_active, register_date, last_login_date)
                   VALUES (?, ?, ?, ?, 'Khách', 'guest', 0, ?, ?)""",
                (name or email.split("@")[0], email, google_id, avatar, now, now),
            )
            user = row_to_dict(db.execute("SELECT * FROM user WHERE id = ?", (cur.lastrowid,)).fetchone())
        token = issue_token(user["id"])
        return {"token": token, "user": user, "is_guest": user["role"] == "guest"}


@router.get("/callback")
def callback(code: str = Query(...), state: str | None = None):
    """Google redirect về đây kèm ?code=. Hai luồng:
      - state=admin-setup → lưu refresh_token Drive, kết thúc.
      - còn lại → login bình thường → JWT.
    """
    if state == "admin-setup":
        token = exchange_admin_code(code)
        save_drive_refresh_token(token)
        return JSONResponse(
            {"ok": True, "message": "Đã lưu DRIVE_REFRESH_TOKEN. Drive sẵn sàng."}
        )
    claims = exchange_code(code)
    user = upsert_user(claims)
    token = issue_token(user["id"])
    # Redirect về FE kèm ?token= — AuthGate đọc và lưu localStorage
    return RedirectResponse(url=f"/?token={token}", status_code=302)


@router.get("/admin-setup")
def admin_setup():
    """Redirect thẳng sang Google consent để admin cấp quyền Drive.
    Truy cập 1 lần trong browser — Google sẽ redirect về /auth/callback?state=admin-setup.
    """
    return RedirectResponse(url=admin_setup_url(), status_code=302)


@router.get("/me")
def me(user: dict = Depends(get_current_user)):
    """FE gọi khi mở app để biết user đăng nhập chưa."""
    return user


@router.post("/logout")
def logout(user: dict = Depends(get_current_user)):
    # JWT là stateless — FE chỉ cần xoá khỏi localStorage.
    # Endpoint này chỉ ghi nhận last_logout_date.
    import time
    from ..core.db import get_db
    with get_db() as db:
        db.execute(
            "UPDATE user SET last_logout_date = ? WHERE id = ?",
            (time.strftime("%Y-%m-%dT%H:%M:%S"), user["id"]),
        )
    return {"ok": True}