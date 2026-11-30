# Gene Pilot — System Design Brief (v1)

> **Tujuan dokumen:** Menjelaskan rancangan awal Gene Pilot dengan bahasa sederhana agar anggota tim, termasuk developer junior, dapat memahami tujuan aplikasi, pembagian service, dan aturan penggunaannya.

---

## 1. Apa itu Gene Pilot?

Gene Pilot adalah aplikasi web untuk membantu pengguna menganalisis sekuens DNA dan memahami hasilnya.

Aplikasi menyediakan tiga jenis analisis utama:

1. Analisis karakteristik dasar sekuens DNA.
2. Identifikasi sekuens dan analisis filogenetik.
3. Pencarian literatur ilmiah yang berkaitan dengan sekuens atau organisme.

Gene Pilot juga memiliki AI Chatbot yang dapat menjelaskan hasil analisis berdasarkan data yang sudah dihasilkan oleh ketiga service tersebut dan sumber ilmiah yang relevan.

> **Prinsip penting:** Proses analisis biologis dilakukan oleh tools bioinformatika. AI bertugas membantu menjelaskan hasilnya, bukan menggantikan proses analisis tersebut.

---

## 2. Teknologi yang digunakan

| Bagian | Teknologi | Kegunaan |
| :--- | :--- | :--- |
| Frontend | Next.js | Tampilan aplikasi yang digunakan pengguna |
| Backend | FastAPI | API dan proses analisis di sisi server |
| Pemrosesan sekuens | Biopython | Membaca dan mengolah data sekuens |
| Pencarian kemiripan | BLAST | Mencari sekuens yang mirip di database |
| Informasi biologis | NCBI Entrez | Mengambil data GenBank, PubMed, dan taxonomy |
| Multiple alignment | MAFFT | Menyelaraskan beberapa sekuens |
| Inferensi filogenetik | IQ-TREE | Mengestimasi pohon filogenetik |
| Database aplikasi | PostgreSQL | Menyimpan akun dan hasil analisis |
| Background jobs | Redis + worker | Menjalankan pekerjaan yang membutuhkan waktu lama |
| AI | LLM dengan kemampuan web search | Menjelaskan hasil dan mencari konteks dari sumber ilmiah |

*Catatan: Tools pendukung dapat disesuaikan saat implementasi. Daftar ini adalah rancangan awal, bukan ketentuan bahwa semua komponen harus dipasang sekaligus.*

---

## 3. Gambaran sistem

Gene Pilot memiliki empat service utama:

```text
                  GENE PILOT
                      |
          +-----------+-----------+
          |           |           |
       Service 1   Service 2   Service 3
         ATGC     Phylogenetic  Literature
        Analysis    Analysis    Fetching
          |           |           |
          +-----------+-----------+
                      |
                  Service 4
               Chatbot Analysis
                      |
                  Frontend
```

- **Service 1, 2, dan 3** menghasilkan data analisis.
- **Service 4** menggunakan hasil tersebut untuk menjawab pertanyaan pengguna.

Service 4 tidak perlu menjalankan ulang BLAST, MAFFT, IQ-TREE, atau pencarian PubMed yang sudah dilakukan. Namun, chatbot dapat menggunakan web search untuk memperoleh konteks tambahan dari artikel yang ditemukan oleh Service 3.

---

## 4. Service 1: ATGC Analysis

### Tujuan
Menghitung karakteristik dasar dari sekuens DNA yang diunggah pengguna.

### Komponen

| Komponen | Tugas |
| :--- | :--- |
| FASTA to String Parser | Membaca file FASTA dan mengambil urutan nukleotidanya |
| Nucleotide Population Count | Menghitung jumlah A, T, G, dan C |
| Sequence Length | Menghitung panjang sekuens |
| GC Content | Menghitung persentase basa G dan C |

**Komponen tambahan yang disarankan:**
- **Sequence Validation:** Memeriksa apakah karakter dalam sekuens valid.
- **Ambiguous Nucleotide Count:** Menghitung basa ambigu, misalnya `N`.
- **AT Content:** Menghitung persentase basa A dan T.

### Contoh hasil

```json
{
  "sequence_length": 1500,
  "nucleotide_count": {
    "A": 400,
    "T": 350,
    "G": 450,
    "C": 300
  },
  "gc_content": 50.0,
  "at_content": 50.0,
  "ambiguous_count": 0
}
```

*Catatan: Angka di atas hanya contoh format output. Jika sekuens mengandung basa ambigu, aturan perhitungan GC Content harus dijelaskan dan diterapkan secara konsisten.*

---

## 5. Service 2: Phylogenetic Analysis

### Tujuan
Mencari sekuens yang memiliki kemiripan, mengambil informasi organisme, lalu membangun pohon filogenetik dari sekuens yang sesuai.

### Alur proses

```text
DNA Sequence
     |
     v
   BLAST
     |
     v
Candidate Filtering
     |
     v
Entrez + Taxonomy
     |
     v
Sequence Collection
     |
     v
   MAFFT
     |
     v
Alignment Validation
     |
     v
  IQ-TREE
     |
     v
Newick Parser
     |
     v
Phylogenetic Tree Data
```

### Komponen

| Komponen | Tugas |
| :--- | :--- |
| BLAST | Mencari sekuens homolog di database |
| Candidate Filtering | Memilih hasil BLAST yang layak digunakan |
| Entrez | Mengambil GenBank record dan metadata accession |
| Taxonomy | Mengambil klasifikasi organisme berdasarkan TaxID |
| MAFFT | Melakukan multiple sequence alignment |
| Alignment Validation | Memeriksa kualitas hasil alignment |
| IQ-TREE | Mengestimasi pohon filogenetik |
| Newick Parser | Membaca file Newick dan mengubahnya menjadi struktur data |

### Informasi yang perlu disimpan

**Dari BLAST:**
- Accession
- Sequence identity
- Query coverage
- E-value
- Alignment length

**Dari Entrez dan Taxonomy:**
- Nama organisme
- TaxID
- Gen atau produk gen jika tersedia
- Taxonomy lineage, misalnya *kingdom, phylum, class, order, family, genus,* dan *species*

**Dari IQ-TREE:**
- Topologi pohon
- Branch length
- Branch support jika dihitung
- Model evolusi yang digunakan
- Informasi parameter analisis

### Catatan ilmiah

- Pohon filogenetik harus dibangun berdasarkan alignment sekuens yang sesuai, bukan berdasarkan urutan klasifikasi taxonomy.
- Data taxonomy dari Entrez digunakan untuk memberi anotasi pada pohon, misalnya nama organisme dan klasifikasinya. Taxonomy tidak digunakan untuk menentukan topologi pohon hasil IQ-TREE.
- Hasil BLAST juga perlu disaring. Jangan langsung mengambil beberapa hit teratas tanpa memeriksa apakah sekuens tersebut benar-benar homolog dan sesuai untuk dibandingkan.

---

## 6. Service 3: Literature Fetching

### Tujuan
Mencari dan menyediakan daftar artikel ilmiah yang berkaitan dengan hasil identifikasi sekuens.

> Service ini menyediakan referensi untuk chatbot. Service ini tidak bertugas menulis penjelasan biologis untuk pengguna.

### Sumber dan teknologi
Menggunakan NCBI Entrez E-utilities, terutama database **PubMed**.

### Alur proses

```text
GenBank Metadata
(Definition, Organism, Gene)
          |
          v
      Query Builder
          |
          v
      PubMed ESearch
          |
          v
      PubMed EFetch
          |
          v
 Literature Filtering
          |
          v
     Literature List
```

### Komponen

| Komponen | Tugas |
| :--- | :--- |
| Query Builder | Membentuk query dari metadata organisme, definition, dan gene |
| Entrez ESearch | Mencari artikel di PubMed |
| Entrez EFetch | Mengambil metadata dan abstrak artikel |
| Literature Filtering | Menghapus duplikasi dan menyaring hasil |
| Relevance Ranking | Mengurutkan artikel berdasarkan relevansi |

### Contoh query

Metadata dari GenBank:

```json
{
  "organism": "Bos taurus",
  "definition": "Cytochrome c oxidase subunit I gene"
}
```

Contoh query PubMed:

```text
("Bos taurus"[Organism])
AND
("Cytochrome c oxidase subunit I"[Title/Abstract])
```

*Catatan: Sintaks query harus mengikuti aturan field tag PubMed. Kata `organism` dan `definition` pada contoh metadata bukan parameter bebas yang bisa langsung dikirim dengan format `organism: ...; definition: ...`.*

### Data artikel yang disimpan

- PMID
- Judul artikel
- Penulis
- Tahun publikasi
- Abstrak
- DOI jika tersedia
- URL artikel
- Query yang menghasilkan artikel tersebut
- Skor atau label relevansi

> **Penting:** Bedakan artikel yang membahas suatu gen, artikel yang membahas suatu organisme, dan artikel yang secara spesifik meneliti accession atau sekuens yang diunggah. Kesamaan nama gen saja tidak membuktikan bahwa artikel tersebut meneliti sekuens pengguna.

---

## 7. Service 4: Chatbot Analysis

### Tujuan
Membantu pengguna memahami hasil analisis DNA melalui percakapan dengan AI. Chatbot menggunakan hasil Service 1, 2, dan 3 sebagai konteks utama.

### Komponen

| Komponen | Tugas |
| :--- | :--- |
| Analysis Context Manager | Mengambil hasil analisis berdasarkan ID analisis |
| Context Retriever | Memilih data yang relevan dengan pertanyaan pengguna |
| Literature Search | Menggunakan daftar artikel dari Service 3 sebagai titik awal pencarian |
| Web Content Retrieval | Mengambil halaman artikel atau konten ilmiah yang tersedia |
| LLM Reasoning | Menyusun penjelasan berdasarkan data dan sumber |
| Citation Manager | Menyertakan referensi yang mendukung jawaban |
| Evidence Validator | Memeriksa apakah klaim sesuai dengan data atau sumber yang tersedia |

### Contoh alur

Pengguna bertanya:
> *"Mengapa gen ini memiliki tingkat konservasi yang tinggi?"*

Chatbot akan:
1. Membaca hasil identifikasi sekuens dari Service 2.
2. Memeriksa data alignment atau informasi lain yang relevan jika tersedia.
3. Membaca daftar literatur dari Service 3.
4. Mencari konteks tambahan dari artikel yang relevan menggunakan web search.
5. Menyusun penjelasan dengan menghubungkan hasil analisis dan bukti ilmiah.
6. Menyertakan referensi yang digunakan.

### Aturan penting

- Chatbot tidak menjalankan ulang BLAST, MAFFT, atau IQ-TREE untuk menjawab pertanyaan biasa.
- Chatbot tidak boleh mengarang hasil analisis yang belum tersedia.
- Chatbot harus membedakan fakta hasil perhitungan, anotasi database, dan interpretasi ilmiah.
- Chatbot harus menyebutkan keterbatasan sumber. Jika hanya abstrak yang tersedia, jangan mengaku telah membaca seluruh artikel.
- Web search digunakan untuk memperkaya konteks, bukan menggantikan hasil analisis yang sudah tersimpan.

---

## 8. Akun pengguna dan akses fitur

Gene Pilot dapat digunakan tanpa akun untuk analisis dasar. Akun diperlukan untuk menyimpan hasil analisis dan menggunakan AI Chatbot.

### Public / Guest User
Pengguna yang belum mendaftar:
- Dapat menggunakan Service 1, 2, dan 3.
- Dapat melihat hasil analisis.
- Tidak dapat menyimpan hasil analisis ke akun.
- Dapat mengekspor satu PDF.
- Tidak dapat menggunakan AI Chatbot.

*Hasil analisis guest bersifat sementara dan tidak masuk ke riwayat akun.*

### Registered / Free User
Pengguna yang sudah mendaftar:
- Dapat menggunakan semua service analisis.
- Dapat menyimpan dan melihat riwayat analisis.
- Mendapatkan lima respons AI gratis.
- Mendapatkan satu kali ekspor PDF gratis.

### Subscriber
Pengguna berlangganan:
- Mendapatkan seluruh fitur akun terdaftar.
- Mendapatkan kuota AI sesuai paket.
- Mendapatkan kuota ekspor sesuai paket.
- Dapat memperoleh benefit tambahan yang ditentukan kemudian.

*Harga dan rincian paket langganan belum ditentukan.*

### Ringkasan akses

| Fitur | Guest | Registered Free | Subscriber |
| :--- | :---: | :---: | :---: |
| Analisis ATGC | Ya | Ya | Ya |
| Analisis filogenetik | Ya | Ya | Ya |
| Literature Fetching | Ya | Ya | Ya |
| Menyimpan hasil | Tidak | Ya | Ya |
| Respons AI | Tidak | 5 gratis | Sesuai paket |
| Ekspor PDF | 1 kali | 1 kali | Sesuai paket |

---

## 9. Kebijakan penyimpanan dan ekspor

### Penyimpanan hasil
- Hasil analisis pengguna terdaftar disimpan dan dihubungkan dengan akun pengguna.
- Hasil analisis guest tidak disimpan sebagai riwayat permanen.
- Setiap analisis memiliki `analysis_id` sebagai identitas unik.
- Backend harus memeriksa kepemilikan analisis sebelum memberikan akses kepada pengguna.

### Ekspor PDF
Pengguna dapat mengunduh laporan PDF bergaya infografis, baik sudah memiliki akun maupun belum.

Isi laporan yang direncanakan:
1. Analysis Overview
2. Nucleotide Statistics
3. Sequence Identification
4. Phylogenetic Tree
5. Literature References
6. Analysis Metadata

### Batas ekspor
- **Guest:** Satu kali ekspor per guest session.
- **Registered Free:** Satu kali ekspor sepanjang masa penggunaan akun gratis.
- **Subscriber:** Mengikuti kuota paket langganan.

*Catatan: Kuota ekspor dihitung per akun atau guest session, bukan per analisis. Backend harus mengelola kuota—jangan hanya menggunakan penghitung di frontend karena pengguna dapat mengubah data di browser.*

---

## 10. Gambaran database awal

Berikut adalah tabel yang kemungkinan diperlukan. Struktur dan relasi detailnya akan dirancang saat implementasi.

| Tabel | Kegunaan |
| :--- | :--- |
| `users` | Data akun pengguna |
| `subscriptions` | Status dan paket langganan |
| `analyses` | Identitas, pemilik, dan status analisis |
| `sequence_results` | Hasil Service 1 |
| `phylogenetic_results` | Hasil Service 2 |
| `literature_results` | Hasil Service 3 |
| `ai_usage` | Catatan penggunaan kuota AI |
| `export_usage` | Catatan kuota ekspor |
| `export_history` | Riwayat ekspor PDF |
| `chat_sessions` | Sesi percakapan |
| `chat_messages` | Pesan pengguna dan jawaban AI |

*Semua hasil dari Service 1, 2, dan 3 perlu dapat dihubungkan melalui `analysis_id`.*

---

## 11. Prinsip implementasi

Beberapa prinsip ini perlu diikuti selama pengembangan:

1. **Pisahkan tanggung jawab.** Setiap service memiliki tugas yang jelas.
2. **Gunakan hasil yang sudah tersedia.** Chatbot membaca hasil analisis, bukan mengulang pipeline tanpa alasan.
3. **Jaga sumber data.** Simpan accession, PMID, parameter, dan sumber informasi jika tersedia.
4. **Validasi input.** File FASTA dan parameter analisis harus diperiksa sebelum diproses.
5. **Gunakan background jobs.** BLAST, MAFFT, dan IQ-TREE dapat membutuhkan waktu. Jangan membuat request frontend menunggu tanpa batas.
6. **Lindungi data pengguna.** Setiap akses ke hasil analisis harus melewati pemeriksaan kepemilikan.
7. **Kelola kuota di backend.** Kuota AI dan ekspor tidak boleh bergantung pada state frontend.
8. **Jangan mengarang hasil ilmiah.** Data yang tidak tersedia harus ditandai sebagai tidak tersedia.

> **Catatan Arsitektur Awal:** Untuk tahap awal, backend dapat dibangun sebagai *modular monolith* menggunakan FastAPI. Artinya, setiap service dipisahkan dalam modul kode, tetapi masih berada dalam satu aplikasi backend. Komponen yang membutuhkan waktu lama dapat dijalankan melalui worker terpisah.

---

## 12. Roadmap pengembangan

Urutan pengerjaan yang disarankan:

| Tahap | Fokus |
| :---: | :--- |
| 1 | Setup Next.js, FastAPI, database, dan struktur proyek |
| 2 | Implementasi Service 1: ATGC Analysis |
| 3 | Implementasi Service 2: Phylogenetic Analysis |
| 4 | Implementasi Service 3: Literature Fetching |
| 5 | Implementasi Service 4: Chatbot Analysis |
| 6 | Authentication, penyimpanan hasil, dan kuota |
| 7 | PDF export dan pembatasan ekspor |
| 8 | Integrasi frontend, pengujian, dan deployment |

*Tahapan ini adalah urutan kerja awal. Beberapa pekerjaan seperti database, autentikasi, dan kontrak API dapat disiapkan lebih awal agar integrasi tidak menumpuk di akhir.*

---

## 13. Hal yang belum diputuskan

Hal-hal berikut sengaja dibiarkan terbuka:

- Harga paket langganan.
- Jumlah respons AI untuk setiap paket premium.
- Jumlah ekspor PDF untuk setiap paket premium.
- Masa penyimpanan hasil analisis guest.
- Batas ukuran file dan panjang sekuens.
- Batas waktu dan kapasitas pemrosesan analisis.
- Penyedia LLM dan web search yang akan digunakan.
- Detail desain visual PDF.

*Keputusan tersebut dapat dibuat setelah kebutuhan teknis, biaya operasional, dan hasil pengujian awal diketahui.*

---

## Penutup

Gene Pilot dirancang sebagai aplikasi bioinformatika yang menggabungkan pemrosesan sekuens, analisis filogenetik, pencarian literatur ilmiah, dan bantuan AI.

Urutan tanggung jawabnya sederhana:

> **Analisis data → Identifikasi biologis → Pencarian literatur → Interpretasi AI.**

Fokus pengembangan awal adalah membuat tiga service analisis menghasilkan data yang benar dan terstruktur. Setelah itu, chatbot dapat dibangun di atas data tersebut agar jawabannya memiliki dasar ilmiah yang dapat ditelusuri.