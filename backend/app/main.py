from fastapi import FastAPI

from app.routes import analyse

from app import services

app = FastAPI(
    title="App Gene Pilot"
)

app.include_router(analyse.router)

@app.get("/")
def root():
    return {"message": services.hitung_atgc_konten(25, 30, 12, 20)}