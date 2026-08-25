# Backend — Chuyên Lý 93-96 Web động

FastAPI + SQLite + Google OAuth + Google Drive (Service Account).

## Setup

Dùng môi trường Python có sẵn `/home/admin/vietbot_env` (đã có fastapi, uvicorn, google libs):

```bash
cd backend
cp .env.example .env       # điền các biến
/home/admin/vietbot_env/bin/uvicorn app.main:app --reload --port 8008
```

`requirements.txt` chỉ để tham khảo / cài bổ sung nếu thiếu:
`/home/admin/vietbot_env/bin/pip install -r requirements.txt`

## Cấu hình Google Cloud (1 lần)

1. Tạo project tại [console.cloud.google.com](https://console.cloud.google.com/)
2. **OAuth consent screen** → External, thêm scope `openid email email profile`
3. **Credentials → OAuth client ID** (Web application):
   - Authorized redirect URIs: `http://localhost:8008/auth/callback`
   - Lấy `CLIENT_ID` + `CLIENT_SECRET` → vào `.env`
4. **APIs & Services → Library**: bật **Google Drive API**
5. **IAM & Admin → Service Accounts** → tạo 1 SA → key JSON → lưu đường dẫn vào `SERVICE_ACCOUNT_FILE`
6. Mở Drive lớp → share thư mục gốc với email của SA (`xxx@project.iam.gserviceaccount.com`) quyền **Editor**
7. Lấy `DRIVE_ROOT_FOLDER_ID` từ URL của folder Drive lớp

## Cấu trúc Drive

```
ROOT_FOLDER_ID/
└── {Tên người gửi}/          ← tự tạo lần upload đầu
    ├── ky-yeu/{past,now,face}/
    ├── ky-uc/
    └── videos/
```

## Endpoints

| Method | Path | Mô tả |
|---|---|---|
| GET  | `/auth/url` | Lấy link consent Google |
| GET  | `/auth/callback?code=` | Đổi code → JWT |
| GET  | `/auth/me` | User hiện tại |
| POST | `/auth/logout` | Ghi `last_logout_date` |
| POST | `/upload/photo` | multipart: file, album, kind, slot, visibility |
| POST | `/upload/video` | multipart: file, album, kind, visibility, description |
| POST | `/share-link` | 3.2: lưu link share Drive cá nhân |
| GET  | `/feed/{ky_yeu\|ky_uc}` | Feed ảnh/video/post |
| POST | `/interact/like/{table}/{id}` | Toggle like |
| POST | `/interact/comment/{table}/{id}` | Thêm comment |

`table` ∈ `photo | video | post`.

## Lưu ý

- File upload tự set quyền `anyone-with-link → reader` (không cần proxy)
- Hiển thị:
  - Ảnh: `https://drive.google.com/thumbnail?id={id}&sz=w1000`
  - Video: iframe `https://drive.google.com/file/d/{id}/preview`
- Video lớn (>100MB) dùng chunked resumable upload (đã bật trong `drive.upload_file`)