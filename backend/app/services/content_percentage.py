# Rafa
def hitung_atgc_konten(jumlah_g, jumlah_a, jumlah_c, jumlah_t, Panjang_dna):
    GC_konten = round(((jumlah_g + jumlah_c) / Panjang_dna) * 100)
    AT_konten = round(((jumlah_a + jumlah_t) / Panjang_dna) * 100)
    return {
        "gc_konten": GC_konten, 
        "at_konten": AT_konten,
    }