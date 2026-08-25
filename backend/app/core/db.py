"""SQLite connection helper — mỗi request một connection (SQLite đủ cho ~44 user)."""
import sqlite3
from contextlib import contextmanager
from .config import DB_PATH


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(
        DB_PATH,
        timeout=15.0,            # chờ tối đa 15s khi DB bị lock
        check_same_thread=False, # uvicorn spawn thread mới per request
    )
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")   # cho phép concurrent reads + writes
    conn.execute("PRAGMA synchronous = NORMAL") # WAL mode + NORMAL = nhanh, an toàn
    conn.execute("PRAGMA busy_timeout = 15000") # 15s
    return conn


@contextmanager
def get_db():
    conn = _connect()
    # Tắt FK trước migration check để DROP TABLE không bị chặn
    conn.execute("PRAGMA foreign_keys = OFF")
    try:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS kyuc_item (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                drive_file_id TEXT NOT NULL UNIQUE,
                file_name     TEXT,
                mime_type     TEXT,
                description   TEXT,
                created_at    TEXT,
                like_count    INTEGER DEFAULT 0,
                share_count   INTEGER DEFAULT 0
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS kyuc_like (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                drive_file_id TEXT NOT NULL,
                fingerprint   TEXT NOT NULL,
                UNIQUE(drive_file_id, fingerprint)
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS kyuc_comment (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                drive_file_id TEXT NOT NULL,
                user_id       INTEGER NOT NULL,
                content       TEXT NOT NULL,
                created_at    TEXT NOT NULL,
                is_deleted    INTEGER DEFAULT 0,
                FOREIGN KEY(drive_file_id) REFERENCES kyuc_item(drive_file_id),
                FOREIGN KEY(user_id) REFERENCES user(id)
            )
        """)
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_kyuc_comment_file_created "
            "ON kyuc_comment(drive_file_id, created_at)"
        )
        conn.execute("""
            CREATE TABLE IF NOT EXISTS kyuc_comment_like (
                id           INTEGER PRIMARY KEY AUTOINCREMENT,
                comment_id   INTEGER NOT NULL,
                fingerprint  TEXT NOT NULL,
                UNIQUE(comment_id, fingerprint)
            )
        """)
        try:
            conn.execute("ALTER TABLE kyuc_comment ADD COLUMN like_count INTEGER DEFAULT 0")
        except sqlite3.OperationalError:
            pass
        try:
            conn.execute(
                "ALTER TABLE kyuc_item ADD COLUMN comment_count INTEGER DEFAULT 0"
            )
        except sqlite3.OperationalError:
            pass
        try:
            conn.execute(
                "ALTER TABLE kyuc_item ADD COLUMN caption TEXT"
            )
        except sqlite3.OperationalError:
            pass
        try:
            conn.execute(
                "ALTER TABLE kyuc_item ADD COLUMN updated_at TEXT"
            )
        except sqlite3.OperationalError:
            pass
        conn.execute("""
            CREATE TABLE IF NOT EXISTS kyy_item (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                member_id     INTEGER NOT NULL,
                member_name   TEXT NOT NULL,
                drive_file_id TEXT NOT NULL,
                file_name     TEXT,
                mime_type     TEXT,
                section       TEXT NOT NULL,
                description   TEXT,
                caption       TEXT,
                like_count    INTEGER DEFAULT 0,
                share_count   INTEGER DEFAULT 0,
                created_at    TEXT,
                updated_at    TEXT,
                UNIQUE(drive_file_id, member_id)
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS kyyeu_compare_meta (
                member_name  TEXT PRIMARY KEY,
                caption      TEXT,
                like_count   INTEGER DEFAULT 0,
                comment_count INTEGER DEFAULT 0,
                created_at   TEXT,
                updated_at   TEXT
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS kyyeu_compare_comment (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                member_name   TEXT NOT NULL,
                user_id       INTEGER NOT NULL,
                content       TEXT NOT NULL,
                created_at    TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES user(id)
            )
        """)
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_kyyeu_compare_comment_member "
            "ON kyyeu_compare_comment(member_name, created_at)"
        )
        conn.execute("""
            CREATE TABLE IF NOT EXISTS kyyeu_compare_comment_like (
                id           INTEGER PRIMARY KEY AUTOINCREMENT,
                comment_id   INTEGER NOT NULL,
                fingerprint  TEXT NOT NULL,
                UNIQUE(comment_id, fingerprint)
            )
        """)
        try:
            conn.execute("ALTER TABLE kyyeu_compare_comment ADD COLUMN like_count INTEGER DEFAULT 0")
        except sqlite3.OperationalError:
            pass
        conn.execute("""
            CREATE TABLE IF NOT EXISTS kyy_caption_history (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                drive_file_id TEXT NOT NULL,
                user_id       INTEGER NOT NULL,
                user_name     TEXT NOT NULL,
                old_caption   TEXT,
                new_caption   TEXT NOT NULL,
                created_at    TEXT NOT NULL
            )
        """)
        conn.execute("""
            CREATE TABLE IF NOT EXISTS kyy_like (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                drive_file_id TEXT NOT NULL,
                fingerprint   TEXT NOT NULL,
                UNIQUE(drive_file_id, fingerprint)
            )
        """)
        # ============================================================
        # tintuc_post — bài viết tin tức do n8n bot đăng tự động
        # Schema: title, content, image_url, source_url, category,
        #         published_at, created_at
        # Index theo published_at DESC để query nhanh
        # ============================================================
        conn.execute("""
            CREATE TABLE IF NOT EXISTS tintuc_post (
                id            INTEGER PRIMARY KEY AUTOINCREMENT,
                title         TEXT NOT NULL,
                content       TEXT NOT NULL,
                image_url     TEXT,
                source_url    TEXT,
                category      TEXT DEFAULT 'Tin tức',
                published_at  TEXT NOT NULL,
                created_at    TEXT NOT NULL,
                is_published  INTEGER NOT NULL DEFAULT 1,
                external_id   TEXT UNIQUE,
                source        TEXT DEFAULT 'n8n'
            )
        """)
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_tintuc_published_at "
            "ON tintuc_post(published_at DESC)"
        )
        try:
            conn.execute(
                "ALTER TABLE user ADD COLUMN drive_folder_id TEXT"
            )
        except sqlite3.OperationalError:
            pass
        # SQLite không hỗ trợ sửa CHECK constraint trực tiếp.
        # Vì init_db.py tạo CHECK (role IN ('admin','member','teacher')), ta cần rebuild table
        # để thêm 'guest'. Check b�ng cách thử insert 'guest' vào bảng tạm; nếu fail → rebuild.
        try:
            conn.execute(
                "INSERT INTO user (name, role) VALUES ('__schema_probe__', 'guest')"
            )
            conn.execute("DELETE FROM user WHERE name = '__schema_probe__'")
        except sqlite3.IntegrityError:
            # Rebuild bảng user với CHECK mới (giữ data).
            # foreign_keys đã OFF từ đầu get_db() → DROP TABLE được phép.
            conn.execute("""
                CREATE TABLE user_new (
                    id                     INTEGER PRIMARY KEY AUTOINCREMENT,
                    name                   TEXT NOT NULL,
                    phone                  TEXT,
                    email                  TEXT,
                    gmail                  TEXT UNIQUE,
                    nickname               TEXT,
                    google_id              TEXT UNIQUE,
                    avatar_url             TEXT,
                    role                   TEXT NOT NULL DEFAULT 'member'
                                           CHECK(role IN ('admin','member','teacher','guest')),
                    bio                    TEXT,
                    drive_folder_id        TEXT,
                    register_date          TEXT,
                    confirm_attendance     INTEGER DEFAULT 0,
                    last_upload_date       TEXT,
                    last_login_date        TEXT,
                    last_logout_date       TEXT,
                    last_interaction_date  TEXT,
                    is_registered          INTEGER NOT NULL DEFAULT 0,
                    is_active              INTEGER NOT NULL DEFAULT 1
                )
            """)
            cols = [r[1] for r in conn.execute("PRAGMA table_info(user)").fetchall()]
            cols_csv = ",".join(c for c in cols if c != 'id')
            conn.execute(
                f"INSERT INTO user_new ({cols_csv}) SELECT {cols_csv} FROM user"
            )
            conn.execute("DROP TABLE user")
            conn.execute("ALTER TABLE user_new RENAME TO user")
        # Bật lại FK enforcement cho cả request này
        conn.execute("PRAGMA foreign_keys = ON")
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def row_to_dict(row: sqlite3.Row | None) -> dict | None:
    return dict(row) if row is not None else None
