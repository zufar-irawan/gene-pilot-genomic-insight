from fastapi import FastAPI

from app.routes import analyse

from app import services

app = FastAPI(
    title="App Gene Pilot"
)

app.include_router(analyse.router)

@app.get("/")
def root():
    #ATGC Analysis
    analisis_atgc = services.analisis_atgc("CGAGTATGTCAGTCGATGTGATGTCAGTAGTC")
    analisis_konten = services.hitung_atgc_konten(
        analisis_atgc["jumlah_g"],
        analisis_atgc["jumlah_a"],
        analisis_atgc["jumlah_c"],
        analisis_atgc["jumlah_t"],
        analisis_atgc["panjang_dna"],
    )

    output = {
        "jumlah_a": analisis_atgc["jumlah_a"],
        "jumlah_t": analisis_atgc["jumlah_t"],
        "jumlah_g": analisis_atgc["jumlah_g"],
        "jumlah_c": analisis_atgc["jumlah_c"],
        "panjang_dna": analisis_atgc["panjang_dna"],
        "gc_konten": analisis_konten["gc_konten"],
        "at_konten": analisis_konten["at_konten"],
    }
    return {"message": output}