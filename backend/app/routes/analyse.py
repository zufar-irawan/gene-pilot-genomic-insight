from fastapi import APIRouter, Depends
# from sqlalchemy.orm import Session

# from app.database import get_db
# from app import models
# from app import schemas

# from app import services

router = APIRouter(
    prefix="/analyse",
    tags=["main"]
)

@router.post("/")
def analyse():
    return 0