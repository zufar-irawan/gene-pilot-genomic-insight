from fastapi import FastAPI

from .config import settings
from app.routes import analyse
from app.routes import auth
from app import services

app = FastAPI(
    title="App Gene Pilot",
    debug=settings.DEBUG
)

app.include_router(analyse.router)
app.include_router(auth.router)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/")
def root():
    return {"message": "API berjalan"}