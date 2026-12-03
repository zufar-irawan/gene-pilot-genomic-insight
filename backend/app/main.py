from fastapi import FastAPI

from app.routes import analyse

from services import service1_cp

app = FastAPI(
    title="App Gene Pilot"
)

app.include_router(analyse.router)

@app.get("/")
def root():
    return {"message": service1_cp.hitung_atgc_konten(25, 30, 12, 20)}