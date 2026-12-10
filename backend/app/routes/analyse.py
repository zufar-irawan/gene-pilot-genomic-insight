from fastapi import APIRouter, UploadFile, File, Depends
from sqlalchemy.orm import Session

from app.config import settings
from app import services
from app.database import get_db
from app.services.common.fasta_parser import fasta_parser
from app.schemas import (
    AnalisisAtgcResponse,
    DeskripsiRequest,
    DeskripsiResponse,
    LiteraturRequest,
    PohonRequest,
)
from app.core.security import get_current_user

router = APIRouter(
    prefix="/analyse",
    tags=["main"],
    dependencies=[Depends(get_current_user)]
)

# Analisis ATGC
@router.post("/analisis_atgc", response_model=AnalisisAtgcResponse)
async def analisis_atgc(
    fasta_file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    # FASTA to String
    dna = await fasta_parser(fasta_file)

    # Analisis Nukleotida
    analisis_atgc = services.analisis_atgc(dna)

    # Analisis GC konten dan AT konten
    analisis_konten = services.hitung_atgc_konten(
        analisis_atgc["jumlah_g"],
        analisis_atgc["jumlah_a"],
        analisis_atgc["jumlah_c"],
        analisis_atgc["jumlah_t"],
        analisis_atgc["panjang_dna"],
    )

    # Simpan hasil analisis (dilakukan di service)
    analisis = services.simpan_hasil_atgc(
        db,
        current_user.id,
        dna,
        analisis_atgc,
        analisis_konten,
    )

    return AnalisisAtgcResponse(
        analisis_id=analisis.id,
        jumlah_a=analisis_atgc["jumlah_a"],
        jumlah_t=analisis_atgc["jumlah_t"],
        jumlah_g=analisis_atgc["jumlah_g"],
        jumlah_c=analisis_atgc["jumlah_c"],
        panjang_dna=analisis_atgc["panjang_dna"],
        gc_konten=analisis_konten["gc_konten"],
        at_konten=analisis_konten["at_konten"],
        dna=dna,
    )

@router.post("/deskripsi", response_model=DeskripsiResponse)
def deskripsi(
    payload: DeskripsiRequest,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    # Deskripsi Sequence
    seq_desc = services.seq_desc(payload.dna, settings.ENTREZ_EMAIL)

    # Simpan deskripsi (dilakukan di service)
    analisis = services.simpan_deskripsi(
        db,
        current_user.id,
        payload.analisis_id,
        seq_desc,
    )

    return {
        **seq_desc,
        "analisis_id": analisis.id,
    }

@router.post("/pohon")
def pohon(
    payload: PohonRequest,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    pohon = services.bangun_pohon(payload.dna, payload.blast_records)

    # Simpan hasil pohon (dilakukan di service); None bila gagal.
    analisis = services.simpan_pohon(
        db,
        current_user.id,
        payload.analisis_id,
        pohon,
    )

    if analisis is None:
        return pohon

    return {
        **pohon,
        "analisis_id": analisis.id,
    }

@router.post("/literatur")
def literatur(payload: LiteraturRequest):
    literatur = services.sequence_to_literature(
        payload.accession,
        definition=payload.definition,
        organism=payload.organism,
        retmax=payload.retmax,
    )
    return literatur
