"""FastAPI app — Web động cho Chuyên Lý 93-96."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .core.config import FRONTEND_ORIGIN
from .routers import auth as auth_router, media as media_router, interact as interact_router, tintuc as tintuc_router

app = FastAPI(title="Chuyên Lý 93-96 — Web động")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_ORIGIN, "http://localhost:5173", "https://chuyenly.vietbot.vn", "https://chuyenly.info"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(media_router.router)
app.include_router(interact_router.router)
app.include_router(tintuc_router.router)


@app.get("/")
def root():
    return {"app": "Chuyên Lý 93-96 — Web động", "status": "ok"}


@app.get("/health")
def health():
    return {"status": "ok"}