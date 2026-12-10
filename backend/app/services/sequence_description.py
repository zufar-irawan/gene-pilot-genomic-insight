# Faza
from uuid import UUID

from Bio import Entrez, SeqIO
from sqlalchemy.orm import Session

from app.models import Analisis, DeskripsiSekuens
from app.services.common.analysis_store import analisis_untuk_hasil, simpan
from app.services.common.blast import jalankan_blast


def seq_desc(dna, entrez_email):
    # Wajib diisi sesuai aturan kebijakan NCBI Entrez
    Entrez.email = entrez_email

    # Jalankan BLAST untuk menemukan Accession Number yang cocok
    blast_record = jalankan_blast(dna)

    # Ambil Accession dari hit terbaik pertama
    top_hit = blast_record.alignments[0]
    accession_id = top_hit.accession

    # Tarik file GenBank dari Entrez menggunakan Accession tersebut
    fetch_handle = Entrez.efetch(db="nucleotide", id=accession_id, rettype="gb", retmode="text")
    gb_record = SeqIO.read(fetch_handle, "genbank")
    fetch_handle.close()

    # Ekstrak metadata yang dibutuhkan
    locus = gb_record.name
    definition = gb_record.description
    accession = gb_record.id
    organism = gb_record.annotations.get("organism", "Tidak tersedia")

    # Mengambil daftar penulis dari referensi pertama
    references = gb_record.annotations.get("references", [])
    authors = references[0].authors if references else "Tidak tersedia"

    return {
        "LOCUS": locus,
        "Definition": definition,
        "Accession": accession,
        "Organism": organism,
        "Authors": authors,
        "Blast_Record": blast_record
    }


def simpan_deskripsi(
    db: Session,
    user_id: UUID,
    analisis_id: UUID | None,
    hasil: dict,
) -> Analisis:
    """Simpan metadata deskripsi sekuens ke analisis terkait."""
    analisis = analisis_untuk_hasil(db, analisis_id, user_id)
    deskripsi = analisis.deskripsi_sekuens
    if deskripsi is None:
        deskripsi = DeskripsiSekuens()
        analisis.deskripsi_sekuens = deskripsi

    deskripsi.locus = hasil["LOCUS"]
    deskripsi.definition = hasil["Definition"]
    deskripsi.organism = hasil["Organism"]
    deskripsi.author = hasil["Authors"]
    deskripsi.accession = hasil["Accession"]

    simpan(db)
    db.refresh(analisis)
    return analisis


