from fastapi import FastAPI

from app.routes import analyse

app = FastAPI(
    title="App Mahasiswa"
)

app.include_router(analyse.router)

@app.get("/")
def root():
    return {"message": "API Telah berjalan"}