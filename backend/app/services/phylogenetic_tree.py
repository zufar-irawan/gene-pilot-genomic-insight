# Raynan
import re
import shutil
import subprocess
import tempfile
from pathlib import Path
from uuid import UUID

from Bio import AlignIO, Phylo
from sqlalchemy.orm import Session

from app.config import settings
from app.models import Analisis, Filogenetik, FilogenetikSekuens
from app.services.common.analysis_store import analisis_untuk_hasil, simpan
from app.services.common.blast import jalankan_blast

# Parameter
MIN_IDENTITY = 0.80      # minimal 80% identitas HSP
MIN_COVERAGE = 0.70      # minimal 70% query tercover
MAX_EVALUE = 1e-10       # ambang signifikansi statistik
MAKS_HIT = 20            # maksimal sequence pembanding
MAKS_PER_SPESIES = 1     # hindari banyak strain yang hampir identik
MIN_SEKUENS = 4          # di bawah ini pohon tidak bermakna / bootstrap gagal
BOOTSTRAP = 1000         # jumlah replikasi ultrafast bootstrap IQ-TREE

# Mengambil nama spesies
def _nama_spesies(hit_def):
    # Heuristik sederhana: dua kata pertama = genus + spesies
    teks = re.sub(r"^(PREDICTED|UNVERIFIED):\s*", "", hit_def.strip())
    return " ".join(teks.split()[:2])

# Menyaring hasil blast
def saring_hit(
    blast_record, 
    min_identity=MIN_IDENTITY, 
    min_coverage=MIN_COVERAGE,
    max_evalue=MAX_EVALUE, 
    maks_hit=MAKS_HIT,
    maks_per_spesies=MAKS_PER_SPESIES
):
    kandidat = []
    query_length = blast_record.query_length or 1
    for aln in blast_record.alignments:
        hsp = aln.hsps[0]
        identity = hsp.identities / hsp.align_length if hsp.align_length else 0
        coverage = (hsp.query_end - hsp.query_start + 1) / query_length
        if identity < min_identity or coverage < min_coverage or hsp.expect > max_evalue:
            continue
        kandidat.append({
            "accession": aln.accession,
            "spesies": _nama_spesies(aln.hit_def),
            "identity": round(identity, 4),
            "coverage": round(coverage, 4),
            "evalue": hsp.expect,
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

# Menulis input untuk MAFFT
def tulis_fasta(dna, hit, path):
    with open(path, "w") as f:
        f.write(f">QUERY\n{dna}\n")
        for h in hit:
            f.write(f">{h['accession']}\n{h['sekuens']}\n")

# Menjalankan MAFFT
def jalankan_mafft(fasta_in, fasta_out):
    exe = settings.MAFFT_PATH or shutil.which("mafft")
    if not exe:
        raise RuntimeError(
            "MAFFT belum terpasang / tidak ada di PATH. "
            "Set MAFFT_PATH di .env atau tambahkan folder MAFFT ke PATH."
        )
    hasil = subprocess.run(
        [str(exe), "--auto", "--quiet", str(fasta_in)],
        capture_output=True, text=True, timeout=600,
    )
    if hasil.returncode != 0:
        raise RuntimeError(f"MAFFT gagal: {hasil.stderr[:200]}")
    Path(fasta_out).write_text(hasil.stdout)

# Membaca alignment
def validasi_alignment(path, min_sekuens=MIN_SEKUENS, maks_gap=0.5):
    aln = AlignIO.read(path, "fasta")
    if len(aln) < min_sekuens:
        return False, "Jumlah sekuens kurang"
    total = len(aln) * aln.get_alignment_length()
    gap = sum(str(r.seq).count("-") for r in aln)
    if total == 0 or gap / total > maks_gap:
        return False, "Alignment terlalu banyak gap"
    return True, "OK"

# Menjalankan IQ-TREE
def jalankan_iqtree(aln_path, prefix, bootstrap=BOOTSTRAP):
    exe = settings.IQTREE_PATH or next(
        (e for e in ("iqtree3", "iqtree2", "iqtree") if shutil.which(e)), None
    )
    if not exe:
        raise RuntimeError(
            "IQ-TREE belum terpasang / tidak ada di PATH. "
            "Set IQTREE_PATH di .env atau tambahkan folder IQ-TREE ke PATH."
        )
    # Opsi berbeda antara IQ-TREE 1.x dan 2.x/3.x
    versi_mayor = 2
    try:
        versi = subprocess.run(
            [str(exe), "--version"], capture_output=True, text=True, timeout=30
        )
        teks_versi = (versi.stdout or "") + (versi.stderr or "")
        cocok = re.search(r"version\s+(\d+)", teks_versi)
        if cocok:
            versi_mayor = int(cocok.group(1))
    except (OSError, subprocess.TimeoutExpired):
        pass
    opsi_bootstrap = "-B" if versi_mayor >= 2 else "-bb"
    opsi_thread = "-T" if versi_mayor >= 2 else "-nt"
    opsi_prefix = "--prefix" if versi_mayor >= 2 else "-pre"
    # Ultrafast bootstrap IQ-TREE mensyaratkan minimal 1000 replikasi
    jumlah_bootstrap = max(bootstrap, 1000)
    hasil = subprocess.run(
        [str(exe), "-s", str(aln_path), "-m", "MFP", opsi_bootstrap, str(jumlah_bootstrap),
         opsi_thread, "AUTO", opsi_prefix, str(prefix), "-redo", "-quiet"],
        capture_output=True, text=True, timeout=1800,
    )
    if hasil.returncode != 0:
        raise RuntimeError(f"IQ-TREE gagal: {hasil.stderr[:200] or hasil.stdout[-200:]}")
    return Path(f"{prefix}.treefile"), Path(f"{prefix}.iqtree")

# Memilih model terbaik berdasarkan BIC
def ambil_model(iqtree_report):
    teks = Path(iqtree_report).read_text()
    m = re.search(r"Best-fit model according to BIC:\s*(\S+)", teks)
    return m.group(1) if m else "Tidak tersedia"

# Mengubah node pohon menjadi dictionary python
def _klad_ke_dict(klad):
    return {
        "name": klad.name,
        "branch_length": klad.branch_length,
        "support": klad.confidence,
        "children": [_klad_ke_dict(c) for c in klad.clades],
    }

# Membaca file newick (string newick, struktur dict bersarang untuk frontend)
def baca_newick(path):
    pohon = Phylo.read(str(path), "newick")
    return Path(path).read_text().strip(), _klad_ke_dict(pohon.root)

# Orkestrator semuanya
def bangun_pohon(dna, blast_record=None):
    # Kirim blast_record kalau BLAST sudah dijalankan (mis. oleh seq_desc)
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

    try:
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
    except (RuntimeError, FileNotFoundError, subprocess.TimeoutExpired) as exc:
        return {"error": f"Gagal membangun pohon: {exc}"}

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

# Menyimpan pohon ke database
def simpan_pohon(
    db: Session,
    user_id: UUID,
    analisis_id: UUID | None,
    hasil: dict,
) -> Analisis | None:
    if "error" in hasil:
        return None

    analisis = analisis_untuk_hasil(db, analisis_id, user_id)
    filogenetik = analisis.filogenetik
    if filogenetik is None:
        filogenetik = Filogenetik()
        analisis.filogenetik = filogenetik

    filogenetik.newick = hasil["newick"]
    filogenetik.pohon = hasil["pohon"]
    filogenetik.model = hasil["model"]
    filogenetik.jumlah_sekuens = hasil["jumlah_sekuens"]
    filogenetik.bootstrap = hasil["parameter"]["bootstrap"]

    # Ganti daftar sekuens lama agar tidak duplikat saat /pohon dipanggil ulang.
    filogenetik.sekuens.clear()
    for sekuens in hasil["sekuens_dipakai"]:
        filogenetik.sekuens.append(
            FilogenetikSekuens(
                accession=sekuens["accession"],
                spesie=sekuens["spesies"],
                identity=sekuens["identity"],
                coverage=sekuens["coverage"],
                evalue=sekuens["evalue"],
            )
        )

    simpan(db)
    db.refresh(analisis)
    return analisis