from fastapi import FastAPI

from .config import settings
from app.routes import analyse
from app import services

app = FastAPI(
    title="App Gene Pilot",
    debug=settings.DEBUG
)

app.include_router(analyse.router)

@app.get("/health")
def health():
    return {"status": "ok"}

@app.get("/")
def root():
    # DNA Testing
    dna = "AAAAATTAGTGCTTTTCTGGTTATTCATATTCATATCACTGCTGTGGCAGCTGGCCTCTTTGCTATAAAAATTACTTTTCTGACGAGGCATGGAGCTAGCTACTGCGGGGAAGGTGAACGAAGTGTTGTTCATGAACAGAGGAGAAGGAGAAAGTAGTTATGCACAAAACTCTTCTTTCACGCAACAAGTGGCCTCAATGGCACAGCCAGCGCTAGAAAATGCAGTTGAAACTCTCTTCTCCAGAGATTTCCACCTTCAAGCTCTTAACGCAGCGGACTTGGGTTGTGCAGCGGGTCCAAACACATTCGCAGTGATTTCTACGATCAAGAGAATGATGGAAAAGAAATGCAGGGAATTGAATTGCCAAACACTGGAACTTCAGGTTTACTTGAATGATCTTTTTGGAAATGATTTCAATACCCTCTTCAAAGGCCTGTCGTCTGAGGTTATTGGTAACAAATGTGAGGAAGTTCCGTGTTATGTGATGGGAGTACCGGGGTCTTTCCATGGCCGGCTTTTTCCTCGTAACAGCTTACATTTAGTTCATTCCTCTTACAGTGTTCATTGGCTTACTCAGGCACCAAAAGGACTCACAAGCAGAGAAGGCTTGGCATTAAACAAGGGGAAGATTTACATATCAAAGACAAGCCCTCCTGTTGTAAGAGAAGCCTACTTATCTCAATTTCATGAAGATTTCACAATGTTTCTCAATGCTAGATCCCAAGAGGTGGTTCCAAATGGTTGTATGGTGTTGATACTTCGTGGTAGGCAATGTTCTGATCCTTCAGACATGCAGAGCTGCTTTACTTGGGAACTATTAGCTATGGCCATTGCTGAATTGGTTTCACAGGGATTGATAGATGAAGATAAATTAGACACCTTCAATATACCCAGCTATTTTGCATCACTTGAGGAAGTGAAAGATATAGTGGAGAGGGACGGATCATTCACAATTGATCATATAGAGGGGTTTGATCTTGATAGCGTAGAAATGCAGGAGAATGATAAATGGGTTAGAGGGGAAAAGTTTACCAAGGTTGTCAGGGCCTTCACAGAGCCTATAATTTCAAACCAGTTTGGACCTGAAATCATGGACAAACTATATGACAAATTCACTCACATTGTAGTTTCAGATTTGGAAGCAAAGCTACCGAAGACCACAAGTATCATCCTAGTGCTTTCCAAGATTGATGGATAGTTTTTTAGTGTTGTGAAATAAACTGTTGTCCCTATCACATATATGCCACTAGAGGGTTGTGCCAATGTATTGCACAAGAAGATTTGAGAGGGGTCAAATATAGAAAGCATTTTGCTCTTGTGTGGAGAGAGAATGTTTTCTTGATTTAAATCTGTGATACCCAAATCGTAATGTTGGGAAGAAATGAGAAGTTGAACATGAAATTTTAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"

    # Analisis Nukleotida
    analisis_atgc = services.analisis_atgc(
        dna
    )

    # Analisis GC konten dan AT konten
    analisis_konten = services.hitung_atgc_konten(
        analisis_atgc["jumlah_g"],
        analisis_atgc["jumlah_a"],
        analisis_atgc["jumlah_c"],
        analisis_atgc["jumlah_t"],
        analisis_atgc["panjang_dna"],
    )

    # Deskripsi Sequence
    seq_desc = services.seq_desc(dna, settings.ENTREZ_EMAIL)

    # Pohon Filogenetik
    pohon = services.bangun_pohon(dna, blast_record=seq_desc["Blast_Record"])

    # Literatur
    literatur = services.sequence_to_literature(
        seq_desc["Blast_Record"],
        definition=seq_desc["Definition"],
        organism=seq_desc["Organism"],
        retmax=10,
    )

    # Output
    output = {
        "jumlah_a": analisis_atgc["jumlah_a"],
        "jumlah_t": analisis_atgc["jumlah_t"],
        "jumlah_g": analisis_atgc["jumlah_g"],
        "jumlah_c": analisis_atgc["jumlah_c"],
        "panjang_dna": analisis_atgc["panjang_dna"],
        "gc_konten": analisis_konten["gc_konten"],
        "at_konten": analisis_konten["at_konten"],
        "LOCUS": seq_desc["LOCUS"],
        "Definition": seq_desc["Definition"],
        "Accession": seq_desc["Accession"],
        "Organism": seq_desc["Organism"],
        "Authors": seq_desc["Authors"],
        "pohon_filogenetik": pohon,
        "literatur": literatur,
    }
    return {"message": output}