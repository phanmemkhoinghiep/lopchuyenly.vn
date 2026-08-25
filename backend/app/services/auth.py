"""Google OAuth 2.0 code flow + JWT session.

Luồng:
  FE → GET /auth/url          (trả link consent Google)
  FE → GET /auth/callback?code=...  (backend đổi code → id_token → upsert user → JWT)
  FE gửi JWT qua header Authorization: Bearer <token>
"""
import time
import jwt
import requests
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2 import id_token as google_id_token
from google_auth_oauthlib.flow import Flow
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

TOKEN_URI = "https://oauth2.googleapis.com/token"

from ..core.config import (
    GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI,
    JWT_SECRET, JWT_ALG, JWT_EXPIRE_HOURS,
)
from ..core.db import get_db, row_to_dict

SCOPES = ["openid", "email", "profile"]
DRIVE_SCOPE = "https://www.googleapis.com/auth/drive"
bearer_scheme = HTTPBearer(auto_error=False)


def build_oauth_flow(scopes=None) -> Flow:
    client_config = {
        "web": {
            "client_id": GOOGLE_CLIENT_ID,
            "client_secret": GOOGLE_CLIENT_SECRET,
            "auth_uri": "https://accounts.google.com/o/oauth2/v2/auth",
            "token_uri": "https://oauth2.googleapis.com/token",
            "redirect_uris": [GOOGLE_REDIRECT_URI],
        }
    }
    # autogenerate_code_verifier=False: flow object không được giữ giữa 2 request
    # (authorization_url và exchange_code tạo Flow riêng) → PKCE sẽ mismatch.
    # Web client có client_secret nên không bắt buộc PKCE.
    return Flow.from_client_config(
        client_config,
        scopes=scopes if scopes is not None else SCOPES,
        redirect_uri=GOOGLE_REDIRECT_URI,
        autogenerate_code_verifier=False,
    )


def authorization_url() -> str:
    flow = build_oauth_flow()
    url, _ = flow.authorization_url(
        access_type="online",
        prompt="select_account",
        include_granted_scopes="true",
    )
    return url


def exchange_code(code: str) -> dict:
    """Đổi authorization code → id_token claims (google_id, email, name, picture).

    Gọi thẳng token_uri qua requests (tránh oauthlib "Scope has changed" khi
    include_granted_scopes=true trả về scope rộng hơn yêu cầu).
    """
    resp = requests.post(
        TOKEN_URI,
        data={
            "code": code,
            "client_id": GOOGLE_CLIENT_ID,
            "client_secret": GOOGLE_CLIENT_SECRET,
            "redirect_uri": GOOGLE_REDIRECT_URI,
            "grant_type": "authorization_code",
        },
        timeout=30,
    )
    body = resp.json()
    if resp.status_code != 200 or "id_token" not in body:
        raise RuntimeError(f"OAuth token error: {body}")
    claims = google_id_token.verify_oauth2_token(
        body["id_token"], GoogleRequest(), GOOGLE_CLIENT_ID
    )
    return {
        "google_id": claims["sub"],
        "email": claims.get("email", ""),
        "name": claims.get("name", ""),
        "picture": claims.get("picture", ""),
    }


def admin_setup_url() -> str:
    """OAuth consent cho admin cấp quyền Drive — kèm refresh_token.

    Dùng access_type=offline + prompt=consent để Google chắc chắn trả refresh_token.
    Redirect URI dùng /auth/callback (state=admin-setup) để không cần đăng ký thêm URI.
    """
    flow = build_oauth_flow(scopes=SCOPES + [DRIVE_SCOPE])
    url, _ = flow.authorization_url(
        access_type="offline",
        prompt="consent",
        include_granted_scopes="true",
        state="admin-setup",
    )
    return url


def exchange_admin_code(code: str) -> str:
    """Đổi code của admin-setup → refresh_token (string).

    Gọi thẳng token_uri qua requests, bỏ qua oauthlib scope-validation
    (Google trả scope rộng hơn yêu cầu → oauthlib ném "Scope has changed".
    """
    resp = requests.post(
        TOKEN_URI,
        data={
            "code": code,
            "client_id": GOOGLE_CLIENT_ID,
            "client_secret": GOOGLE_CLIENT_SECRET,
            "redirect_uri": GOOGLE_REDIRECT_URI,
            "grant_type": "authorization_code",
        },
        timeout=30,
    )
    body = resp.json()
    if resp.status_code != 200 or "refresh_token" not in body:
        raise RuntimeError(f"OAuth token error: {body}")
    return body["refresh_token"]


def save_drive_refresh_token(token: str) -> None:
    """Ghi DRIVE_REFRESH_TOKEN vào .env + set env cho process hiện tại + reset cache Drive."""
    import os
    from ..core.config import BASE_DIR

    env_path = BASE_DIR / ".env"
    key = "DRIVE_REFRESH_TOKEN="
    lines = env_path.read_text(encoding="utf-8").splitlines() if env_path.exists() else []
    replaced = False
    for i, ln in enumerate(lines):
        if ln.startswith(key):
            lines[i] = key + token
            replaced = True
            break
    if not replaced:
        lines.append(key + token)
    env_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    os.environ["DRIVE_REFRESH_TOKEN"] = token

    # reset module-level cache để Drive service rebuild với token mới
    from . import drive
    drive.reset_service_cache()


def upsert_user(claims: dict) -> dict:
    """Map Gmail → user. Nếu email không trong 44 thành viên → tạo user guest.

    Quy tắc:
      1. Nếu email có trong user.gmail → existing member flow.
      2. Nếu email KO có → tạo/cập nhật user guest (role='guest', is_active=0).
      3. Guest user: google_id, email, name, avatar từ Google; nickname = 'Khách'.
    """
    now = time.strftime("%Y-%m-%dT%H:%M:%S")
    with get_db() as db:
        row = db.execute(
            "SELECT * FROM user WHERE gmail = ?", (claims["email"],)
        ).fetchone()
        if row is not None:
            # Existing member
            if row["google_id"] and row["google_id"] != claims["google_id"]:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Tài khoản {row['name']} đã được đăng ký bởi Gmail khác.",
                )
            first_login = row["register_date"] is None
            db.execute(
                """UPDATE user SET google_id = ?, email = ?, nickname = COALESCE(NULLIF(nickname, ''), ?),
                   avatar_url = ?, register_date = COALESCE(register_date, ?), last_login_date = ?,
                   is_registered = 1
                   WHERE id = ?""",
                (claims["google_id"], claims["email"], claims["name"],
                 claims["picture"], now, now, row["id"]),
            )
            user = row_to_dict(db.execute("SELECT * FROM user WHERE id = ?", (row["id"],)).fetchone())
            user["first_login"] = first_login
            return user

        # Guest flow: email not in 44-member list
        # Check if guest user already exists for this google_id
        guest_row = db.execute(
            "SELECT * FROM user WHERE google_id = ? AND role = 'guest'", (claims["google_id"],)
        ).fetchone()
        if guest_row:
            # Update existing guest
            db.execute(
                """UPDATE user SET email = ?, name = ?, avatar_url = ?, last_login_date = ?
                   WHERE id = ?""",
                (claims["email"], claims["name"], claims["picture"], now, guest_row["id"]),
            )
            user = row_to_dict(db.execute("SELECT * FROM user WHERE id = ?", (guest_row["id"],)).fetchone())
            user["first_login"] = False
            return user

        # Create new guest
        cur = db.execute(
            """INSERT INTO user (name, email, google_id, avatar_url, nickname, role, is_active, register_date, last_login_date)
               VALUES (?, ?, ?, ?, 'Khách', 'guest', 0, ?, ?)""",
            (claims["name"], claims["email"], claims["google_id"], claims["picture"], now, now),
        )
        user = row_to_dict(db.execute("SELECT * FROM user WHERE id = ?", (cur.lastrowid,)).fetchone())
        user["first_login"] = True
        return user


def issue_token(user_id: int) -> str:
    payload = {
        "uid": user_id,
        "iat": int(time.time()),
        "exp": int(time.time()) + JWT_EXPIRE_HOURS * 3600,
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    """Dependency: giải mã JWT → trả về user row.

    Guest users (role='guest', is_active=0) được phép pass — chỉ block nếu user không tồn tại.
    Caller nên check `user.get("role") == "guest"` để restrict nếu cần.
    """
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Chưa đăng nhập")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token không hợp lệ")
    with get_db() as db:
        user = row_to_dict(db.execute("SELECT * FROM user WHERE id = ?", (payload["uid"],)).fetchone())
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Tài khoản không tồn tại")
    return user
