# Sutha
from Bio import Entrez, SeqIO
from Bio.Blast import NCBIWWW, NCBIXML

from app.config import settings
Entrez.email = settings.ENTREZ_EMAIL

NOISE = {
    "complete", "partial", "genome", "genomic", "sequence", "cds", "mrna",
    "dna", "rna", "clone", "strain", "isolate", "chromosome", "contig",
    "scaffold", "assembly", "gene", "region", "predicted", "uncharacterized",
    "mitochondrion", "mitochondrial", "voucher", "segment", "variant",
    "transcript", "shotgun", "whole", "ribosomal", "x1", "x2", "like",
}

# BLAST
def blast_to_accession(blast_record):
    record = blast_record

    if not record.alignments:
        raise RuntimeError("Tidak ada hit BLAST.")

    top = record.alignments[0]
    hsp = top.hsps[0]
    identity = hsp.identities / hsp.align_length * 100
    print(f"    Hit teratas : {top.accession} | E-value={hsp.expect:.2e} "
          f"| identity={identity:.1f}%")
    return top.accession

# Entrez Definition
def get_definition(accession, definition, organism):
    return definition, organism, accession

# Build Query
def build_query(definition: str, organism: str, max_terms=4) -> str:
    """Susun query PubMed: organisme AND (kata kunci dari definisi)."""
    # buang nama organisme dari definisi agar tersisa nama gen/produk
    text = definition.replace(organism, " ")
    text = re.sub(r"[^A-Za-z0-9\-\s]", " ", text)

    keywords = []
    for tok in text.split():
        if tok.lower() in NOISE or tok.isdigit() or len(tok) < 3:
            continue
        if tok.lower() not in (k.lower() for k in keywords):
            keywords.append(tok)
    keywords = keywords[:max_terms]

    parts = []
    if organism:
        parts.append(f'"{organism}"[Title/Abstract]')
    if keywords:
        kw = " OR ".join(f'"{k}"[Title/Abstract]' for k in keywords)
        parts.append(f"({kw})")

    query = " AND ".join(parts)
    print(f"[3] Query PubMed: {query}")
    return query

# PubMed
def search_pubmed(query: str, retmax=10):
    """esearch -> daftar PMID, lalu efetch -> metadata artikel."""
    print("[4] Mencari di PubMed...")
    handle = Entrez.esearch(db="pubmed", term=query, retmax=retmax, sort="relevance")
    result = Entrez.read(handle)
    handle.close()

    ids = result["IdList"]
    print(f"    Total hasil: {result['Count']} (ditampilkan {len(ids)})")
    if not ids:
        return []

    time.sleep(0.34)  # patuhi rate limit NCBI
    handle = Entrez.efetch(db="pubmed", id=",".join(ids), retmode="xml")
    records = Entrez.read(handle)
    handle.close()

    articles = []
    for art in records["PubmedArticle"]:
        cit = art["MedlineCitation"]
        a = cit["Article"]
        year = ""
        try:
            year = a["Journal"]["JournalIssue"]["PubDate"].get("Year", "")
        except Exception:
            pass
        articles.append({
            "pmid": str(cit["PMID"]),
            "title": str(a["ArticleTitle"]),
            "journal": str(a["Journal"]["Title"]),
            "year": year,
        })
    return articles

# Main
def sequence_to_literature(seq: str, blast_record, retmax=10):
    seq = re.sub(r"\s+", "", seq).upper()
    accession = blast_to_accession(blast_record)
    time.sleep(0.34)
    definition, organism = get_definition(accession, definition, organism)
    query = build_query(definition, organism)
    return search_pubmed(query, retmax=retmax)


if __name__ == "__main__":
    input_seq = """

ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTGGTGAGGCCCTGGGCAG
    """

    hasil = sequence_to_literature(input_seq, retmax=10)

    print("\n=== LITERATUR DITEMUKAN ===")
    for i, h in enumerate(hasil, 1):
        print(f"{i}. [{h['year']}] {h['title']}")
        print(f"   {h['journal']} | https://pubmed.ncbi.nlm.nih.gov/{h['pmid']}/")