# Raynan
# Raynan
# Service 2: Phylogenetic Tree
# Alur: BLAST -> saring hit -> kumpulkan sekuens -> MAFFT -> validasi -> IQ-TREE -> parse Newick
import re
import shutil
import subprocess
import tempfile
from pathlib import Path

from Bio import AlignIO, Phylo
from Bio.Blast import NCBIWWW, NCBIXML

# ---------- Parameter (bisa diubah, catat alasannya di laporan) ----------
MIN_IDENTITY = 0.80      # identity minimal (0-1)
MIN_COVERAGE = 0.70      # query coverage minimal (0-1)
MAX_EVALUE = 1e-10
MAKS_HIT = 20            # jumlah hit maksimal untuk pohon
MAKS_PER_SPESIES = 1     # hindari banyak strain yang hampir identik
MIN_SEKUENS = 4          # di bawah ini pohon tidak bermakna / bootstrap gagal
BOOTSTRAP = 1000


def jalankan_blast(dna, hitlist_size=50):
    """BLAST remote ke NCBI. Lambat, jalankan sebagai background job."""
    handle = NCBIWWW.qblast(
        program="blastn", database="nt", sequence=dna, hitlist_size=hitlist_size
    )
    return NCBIXML.read(handle)


def _nama_spesies(hit_def):
    # Heuristik sederhana: dua kata pertama = genus + spesies
    teks = re.sub(r"^(PREDICTED|UNVERIFIED):\s*", "", hit_def.strip())
    return " ".join(teks.split()[:2])


def saring_hit(blast_record, min_identity=MIN_IDENTITY, min_coverage=MIN_COVERAGE,
               max_evalue=MAX_EVALUE, maks_hit=MAKS_HIT,
               maks_per_spesies=MAKS_PER_SPESIES):
    """Pilih hit yang layak. Pakai HSP terbaik tiap hit."""
    kandidat = []
    for aln in blast_record.alignments:
        hsp = aln.hsps[0]
        identity = hsp.identities / hsp.align_length
        coverage = (hsp.query_end - hsp.query_start + 1) / blast_record.query_length
        if identity < min_identity or coverage < min_coverage or hsp.expect > max_evalue:
            continue
        kandidat.append({
            "accession": aln.accession,
            "spesies": _nama_spesies(aln.hit_def),
            "identity": round(identity, 4),
            "coverage": round(coverage, 4),
            "evalue": hsp.expect,
            # bagian subjek yang ter-align, sudah searah dengan query
            "sekuens": hsp.sbjct.replace("-", "").upper(),
        })

    kandidat.sort(key=lambda k: (-k["identity"], k["evalue"]))
    terpilih, hitung_spesies = [], {}
    for k in kandidat:
        if hitung_spesies.get(k["spesies"], 0) >= maks_per_spesies:
            continue
        hitung_spesies[k["spesies"]] = hitung_spesies.get(k["spesies"], 0) + 1
        terpilih.append(k)
        if len(terpilih) >= maks_hit:
            break
    return terpilih


def tulis_fasta(dna, hit, path):
    with open(path, "w") as f:
        f.write(f">QUERY\n{dna}\n")
        for h in hit:
            f.write(f">{h['accession']}\n{h['sekuens']}\n")


def jalankan_mafft(fasta_in, fasta_out):
    hasil = subprocess.run(
        ["mafft", "--auto", "--quiet", str(fasta_in)],
        capture_output=True, text=True, timeout=600,
    )
    if hasil.returncode != 0:
        raise RuntimeError(f"MAFFT gagal: {hasil.stderr[:200]}")
    Path(fasta_out).write_text(hasil.stdout)


def validasi_alignment(path, min_sekuens=MIN_SEKUENS, maks_gap=0.5):
    aln = AlignIO.read(path, "fasta")
    if len(aln) < min_sekuens:
        return False, "Jumlah sekuens kurang"
    total = len(aln) * aln.get_alignment_length()
    gap = sum(str(r.seq).count("-") for r in aln)
    if total == 0 or gap / total > maks_gap:
        return False, "Alignment terlalu banyak gap"
    return True, "OK"


def jalankan_iqtree(aln_path, prefix, bootstrap=BOOTSTRAP):
    exe = next((e for e in ("iqtree3", "iqtree2", "iqtree") if shutil.which(e)), None)
    if exe is None:
        raise RuntimeError("IQ-TREE belum terpasang")
    hasil = subprocess.run(
        [exe, "-s", str(aln_path), "-m", "MFP", "-B", str(bootstrap),
         "-T", "AUTO", "--prefix", str(prefix), "-redo", "-quiet"],
        capture_output=True, text=True, timeout=1800,
    )
    if hasil.returncode != 0:
        raise RuntimeError(f"IQ-TREE gagal: {hasil.stderr[:200] or hasil.stdout[-200:]}")
    return Path(f"{prefix}.treefile"), Path(f"{prefix}.iqtree")


def ambil_model(iqtree_report):
    teks = Path(iqtree_report).read_text()
    m = re.search(r"Best-fit model according to BIC:\s*(\S+)", teks)
    return m.group(1) if m else "Tidak tersedia"


def _klad_ke_dict(klad):
    return {
        "name": klad.name,
        "branch_length": klad.branch_length,
        "support": klad.confidence,
        "children": [_klad_ke_dict(c) for c in klad.clades],
    }


def baca_newick(path):
    """Newick -> (string newick, struktur dict bersarang untuk frontend)."""
    pohon = Phylo.read(str(path), "newick")
    return Path(path).read_text().strip(), _klad_ke_dict(pohon.root)


def bangun_pohon(dna, blast_record=None):
    """Fungsi utama. Kirim blast_record kalau BLAST sudah dijalankan (mis. oleh seq_desc)."""
    dna = dna.strip().upper()
    if blast_record is None:
        blast_record = jalankan_blast(dna)

    hit = saring_hit(blast_record)
    if len(hit) < MIN_SEKUENS - 1:  # +1 sekuens query
        # Longgarkan filter satu kali
        hit = saring_hit(blast_record, min_identity=MIN_IDENTITY - 0.1,
                         min_coverage=MIN_COVERAGE - 0.2)
    if len(hit) < MIN_SEKUENS - 1:
        return {"error": "Sekuens pembanding tidak cukup untuk membangun pohon"}

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        fasta, aligned = tmp / "input.fasta", tmp / "aligned.fasta"
        tulis_fasta(dna, hit, fasta)
        jalankan_mafft(fasta, aligned)

        valid, pesan = validasi_alignment(aligned)
        if not valid:
            return {"error": f"Alignment tidak valid: {pesan}"}

        treefile, report = jalankan_iqtree(aligned, tmp / "pohon")
        newick, pohon = baca_newick(treefile)
        model = ambil_model(report)

    return {
        "newick": newick,
        "pohon": pohon,
        "model": model,
        "jumlah_sekuens": len(hit) + 1,
        "sekuens_dipakai": [{k: h[k] for k in ("accession", "spesies", "identity", "coverage", "evalue")}
                            for h in hit],
        "parameter": {"min_identity": MIN_IDENTITY, "min_coverage": MIN_COVERAGE,
                      "max_evalue": MAX_EVALUE, "bootstrap": BOOTSTRAP},
    }