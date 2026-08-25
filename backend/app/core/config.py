"""Cấu hình backend từ biến môi trường (.env)."""
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env")

# Google OAuth (Web client trong Google Cloud Console)
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")
GOOGLE_REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:8000/auth/callback")

# Drive — dùng OAuth user credentials (refresh_token của admin)
DRIVE_REFRESH_TOKEN = os.getenv("DRIVE_REFRESH_TOKEN", "")
DRIVE_ROOT_FOLDER_ID = os.getenv("DRIVE_ROOT_FOLDER_ID", "")

# Folder công khai chứa ảnh Ký Ức — folder này phải có quyền truy cập của admin OAuth.
KY_UC_DRIVE_FOLDER_ID = os.getenv("KY_UC_DRIVE_FOLDER_ID", "1k26Dk6Fcp-Awrd9OkCaoCQS3OlDlTJS9")

# Folder Kỷ Yếu (chứa 1 subfolder mỗi thành viên). Subfolder "Compare Slider" trong
# mỗi người dùng cho phần Trước/Sau, các ảnh còn lại cho phần Cá nhân.
KY_YEU_DRIVE_FOLDER_ID = os.getenv("KY_YEU_DRIVE_FOLDER_ID", "1LxgvIhgn7PliXWVK0J_MiwFwSfv_rhx8")

# Session JWT
JWT_SECRET = os.getenv("JWT_SECRET", "change-me")
JWT_ALG = "HS256"
JWT_EXPIRE_HOURS = int(os.getenv("JWT_EXPIRE_HOURS", "72"))

# DB
DB_PATH = os.getenv("DB_PATH", str(BASE_DIR.parent / "data" / "chuyenly.db"))

# CORS — frontend origin
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")

# N8N API key — dùng để xác thực bot đăng tin tự động
API_KEY = os.getenv("API_KEY", "change-me-api-key")
