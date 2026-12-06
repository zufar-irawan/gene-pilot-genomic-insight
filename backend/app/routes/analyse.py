from fastapi import APIRouter, Depends
# from sqlalchemy.orm import Session

from app.config import settings
from app import services

# from app.database import get_db
# from app import models
# from app import schemas

# from app import services

router = APIRouter(
    prefix="/analyse",
    tags=["main"]
)

# Analisis ATGC
@router.post("/analisis_atgc")
def analyse():
    # analisis_atgc = services.analisis_atgc(dna)
    # analisis_konten = services.hitung_atgc_konten(
    #     analisis_atgc["jumlah_g"],
    #     analisis_atgc["jumlah_a"],
    #     analisis_atgc["jumlah_c"],
    #     analisis_atgc["jumlah_t"],
    #     analisis_atgc["panjang_dna"],
    # )
    return 0