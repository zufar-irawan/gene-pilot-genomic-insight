# Sutha
import re
import time

from Bio import Entrez, SeqIO

from app.config import settings

Entrez.email = settings.ENTREZ_EMAIL
Entrez.tool = "GenePilot"

# Parameter kata-kata yang umum
NOISE = {
    "complete", "partial", "genome", "genomic", "sequence", "cds", "mrna",
    "dna", "rna", "clone", "strain", "isolate", "chromosome", "contig",
    "scaffold", "assembly", "gene", "region", "predicted", "uncharacterized",
    "mitochondrion", "mitochondrial", "voucher", "segment", "variant",
    "transcript", "shotgun", "whole", "ribosomal", "x1", "x2", "like",
}

# Entrez Definition
def get_definition(accession):
    # Ambil definisi dan organisme dari GenBank berdasarkan accession.
    handle = Entrez.efetch(
        db="nucleotide", id=accession, rettype="gb", retmode="text"
    )
    try:
        record = SeqIO.read(handle, "genbank")
    finally:
        handle.close()

    return (
        record.description,
        record.annotations.get("organism", ""),
        accession,
    )


# Build Query
def build_query(definition: str, organism: str, max_terms=4) -> str:
    # buang nama organisme dari definisi agar tersisa nama gen/produk
    if organism:
        text = re.sub(re.escape(organism), " ", definition, flags=re.IGNORECASE)
    else:
        text = definition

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
    return query


# PubMed
def search_pubmed(query: str, retmax=10):
    # esearch -> daftar PMID, lalu efetch -> metadata artikel.
    handle = Entrez.esearch(
        db="pubmed", term=query, retmax=retmax, sort="relevance"
    )
    result = Entrez.read(handle)
    handle.close()

    ids = result["IdList"]
    print(f"    Total hasil: {result['Count']} (ditampilkan {len(ids)})")
    if not ids:
        return []

    time.sleep(0.34)  # rate limit NCBI
    handle = Entrez.efetch(
        db="pubmed", id=",".join(ids), retmode="xml"
    )
    records = Entrez.read(handle)
    handle.close()

    articles = []
    for art in records.get("PubmedArticle", []):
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
def sequence_to_literature(
    accession: str,
    definition: str | None = None,
    organism: str | None = None,
    retmax: int = 10,
):
    # Accession cukup diambil dari respons /deskripsi; BLAST tidak perlu diulang.
    if not definition or not organism:
        definition, organism, accession = get_definition(accession)

    query = build_query(definition, organism)
    if not query:
        return []

    return search_pubmed(query, retmax=retmax)
