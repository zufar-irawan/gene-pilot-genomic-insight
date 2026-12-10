from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from pathlib import Path
from uuid import UUID

from app.config import settings
from app import services
from app.database import get_db
from app.services.common.fasta_parser import fasta_parser
from app.schemas import (
    AnalisisAtgcResponse,
    DeskripsiRequest,
    DeskripsiResponse,
    DetailAnalisisResponse,
    LiteraturRequest,
    PohonRequest,
    RiwayatAnalisisItem,
)
from app.core.security import get_current_user

from app.services.common.r2 import delete_file, upload_fasta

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
    filename = Path(fasta_file.filename or "").name

    # Samakan dengan ekstensi yang diterima frontend.
    if Path(filename).suffix.lower() not in [".fasta", ".fa", ".fas", ".fna", ".txt"]:
        raise HTTPException(
            status_code=400,
            detail="Invalid FASTA file"
        )

    # FASTA to String
    try:
        dna = await fasta_parser(fasta_file)
    except Exception:
        raise HTTPException(
            status_code=400,
            detail="File FASTA tidak dapat dibaca",
        )

    if not dna:
        raise HTTPException(
            status_code=400,
            detail="File FASTA tidak berisi sekuens DNA yang valid"
        )

    # Normalisasi agar basa lowercase ikut terhitung (A/T/G/C).
    dna = "".join(dna.split()).upper()

    if not dna:
        raise HTTPException(
            status_code=400,
            detail="File FASTA tidak berisi sekuens DNA yang valid"
        )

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

    # Parser sudah membaca file sampai habis; kembalikan posisi sebelum upload.
    await fasta_file.seek(0)

    try:
        filename, object_key = await run_in_threadpool(
            upload_fasta,
            fasta_file.file,
            filename,
            current_user.id,
        )
    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Failed to upload file"
        )

    # Simpan hasil analisis + info file (dilakukan di service)
    try:
        analisis = services.simpan_hasil_atgc(
            db,
            current_user.id,
            dna,
            analisis_atgc,
            analisis_konten,
            filename=filename,
            object_key=object_key,
        )
    except Exception:
        # Jangan tinggalkan file yatim di R2 bila penyimpanan DB gagal.
        try:
            await run_in_threadpool(delete_file, object_key)
        except Exception:
            pass
        raise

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

@router.get("/riwayat", response_model=list[RiwayatAnalisisItem])
def riwayat_analisis(
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    # Hanya analisis milik user yang sedang login.
    return services.daftar_analisis(db, current_user.id)


@router.get(
    "/riwayat/{analisis_id}",
    response_model=DetailAnalisisResponse,
)
def detail_riwayat_analisis(
    analisis_id: UUID,
    db: Session = Depends(get_db),
    current_user = Depends(get_current_user),
):
    analisis = services.detail_analisis(
        db,
        analisis_id,
        current_user.id,
    )

    detail = DetailAnalisisResponse.model_validate(analisis)
    return detail.model_copy(
        update={"download_url": services.buat_download_url(analisis)}
    )


@router.post("/literatur")
def literatur(payload: LiteraturRequest):
    # Accession berasal dari Blast_Record /deskripsi, atau dari riwayat.
    literatur = services.sequence_to_literature(
        payload.accession,
        definition=payload.definition,
        organism=payload.organism,
        retmax=payload.retmax,
    )
    return literatur
