from fastapi import APIRouter, UploadFile, File

from app.config import settings
from app import services
from app.schemas import LiteraturRequest, PohonRequest
from app.services.common.fasta_parser import fasta_parser

# from app.database import get_db
# from app import models
# from app import schemas

router = APIRouter(
    prefix="/analyse",
    tags=["main"]
)

# Analisis ATGC
@router.post("/analisis_atgc")
async def analisis_atgc(
    fasta_file: UploadFile = File(...)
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

    return {
        "jumlah_a": analisis_atgc["jumlah_a"],
        "jumlah_t": analisis_atgc["jumlah_t"],
        "jumlah_g": analisis_atgc["jumlah_g"],
        "jumlah_c": analisis_atgc["jumlah_c"],
        "panjang_dna": analisis_atgc["panjang_dna"],
        "gc_konten": analisis_konten["gc_konten"],
        "at_konten": analisis_konten["at_konten"],
        "dna": dna,
    } 

@router.post("/deskripsi")
def deskripsi(dna: str):
    # Deskripsi Sequence
    seq_desc = services.seq_desc(dna, settings.ENTREZ_EMAIL)
    return seq_desc

@router.post("/pohon")
def pohon(payload: PohonRequest):
    # Pohon Filogenetik memakai kembali Blast_Record dari /deskripsi,
    # sehingga BLAST tidak dijalankan ulang.
    pohon = services.bangun_pohon(payload.dna, payload.blast_records)
    return pohon

@router.post("/literatur")
def literatur(payload: LiteraturRequest):
    # Literatur memakai Accession, Definition, dan Organism dari /deskripsi.
    literatur = services.sequence_to_literature(
        payload.accession,
        definition=payload.definition,
        organism=payload.organism,
        retmax=payload.retmax,
    )
    return literatur