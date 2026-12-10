from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from app.routes import analyse
from app.routes import auth
from app import services

app = FastAPI(
    title="App Gene Pilot",
    debug=settings.DEBUG
)

# Izinkan frontend Next.js memanggil API dari browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in settings.FRONTEND_ORIGINS.split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyse.router)
app.include_router(auth.router)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/")
def root():
    return {"message": "API berjalan"}