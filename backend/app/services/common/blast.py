from Bio.Blast import NCBIWWW, NCBIXML

def jalankan_blast(dna, hitlist_size=20):
    handle = NCBIWWW.qblast(
        program="blastn",
        database="core_nt",     # lebih kecil dan lebih cepat dari nt
        sequence=dna,
        megablast="on",         # cocok untuk sekuens yang mirip antarspesies
        hitlist_size=hitlist_size,
        descriptions=hitlist_size,
        alignments=hitlist_size,
    )
    return NCBIXML.read(handle)