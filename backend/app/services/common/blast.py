from Bio.Blast import NCBIWWW, NCBIXML

def jalankan_blast(dna, hitlist_size=50):
    handle = NCBIWWW.qblast(
        program="blastn", database="nt", sequence=dna, hitlist_size=hitlist_size
    )
    return NCBIXML.read(handle)