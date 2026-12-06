# Faza
from Bio import Entrez, SeqIO
from Bio.Blast import NCBIWWW, NCBIXML

def seq_desc(dna):
    # Wajib diisi sesuai aturan kebijakan NCBI Entrez
    Entrez.email = "email_anda@example.com"

    # 2. Jalankan BLAST untuk menemukan Accession Number yang cocok
    blast_handle = NCBIWWW.qblast(program="blastn", database="nt", sequence=dna)
    blast_record = NCBIXML.read(blast_handle)

    # Ambil Accession dari hit terbaik pertama
    top_hit = blast_record.alignments[0]
    accession_id = top_hit.accession

    # 3. Tarik file GenBank dari Entrez menggunakan Accession tersebut
    fetch_handle = Entrez.efetch(db="nucleotide", id=accession_id, rettype="gb", retmode="text")
    gb_record = SeqIO.read(fetch_handle, "genbank")
    fetch_handle.close()

    # 4. Ekstrak metadata yang dibutuhkan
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
        "Authors": authors
    }


