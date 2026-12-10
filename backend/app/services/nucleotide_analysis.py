from uuid import UUID

from sqlalchemy.orm import Session

from app.models import Analisis, Sekuens
from app.services.common.analysis_store import analisis_untuk_hasil, simpan

## Parse a FASTA file
# fasta_file = "example.fasta"
# for record in SeqIO.parse(fasta_file, "fasta"):
#     print("Sequence ID:", record.id)
#     print("Description:", record.description)
#     print("Sequence:", record.seq, "\n")
def analisis_atgc(dna):
    
    jumlah_a = 0
    jumlah_t = 0
    jumlah_g = 0
    jumlah_c = 0
    for i in dna :
        if i == "A":
            jumlah_a += 1
        elif i == "T":
            jumlah_t += 1
        elif i == "G":
            jumlah_g += 1
        elif i == "C":
            jumlah_c += 1
    output = {
        "jumlah_a": jumlah_a, 
        "jumlah_t": jumlah_t,
        "jumlah_g": jumlah_g,
        "jumlah_c": jumlah_c,
        "panjang_dna": len(dna),
    }
    return output


def simpan_hasil_atgc(
    db: Session,
    user_id: UUID,
    dna: str,
    hasil_atgc: dict,
    hasil_konten: dict,
    filename: str | None = None,
    object_key: str | None = None,
) -> Analisis:
    """Simpan hasil analisis ATGC sebagai baris analisis + sekuens (1:1)."""
    analisis = analisis_untuk_hasil(db, None, user_id)
    analisis.filename = filename
    analisis.object_key = object_key
    analisis.sekuens = Sekuens(
        jumlah_a=hasil_atgc["jumlah_a"],
        jumlah_t=hasil_atgc["jumlah_t"],
        jumlah_g=hasil_atgc["jumlah_g"],
        jumlah_c=hasil_atgc["jumlah_c"],
        konten_at=int(hasil_konten["at_konten"]),
        konten_gc=int(hasil_konten["gc_konten"]),
        panjang=hasil_atgc["panjang_dna"],
        sequence_dna=dna,
    )

    simpan(db)
    db.refresh(analisis)
    return analisis