This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

1. Jalankan backend FastAPI (default `http://localhost:8000`).
2. Siapkan environment frontend:

```bash
cp .env.example .env.local
# sesuaikan NEXT_PUBLIC_API_URL bila backend tidak di localhost:8000
```

3. Jalankan development server:

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Aplikasi mewajibkan login;
akun dibuat administrator melalui `backend/scripts/seed_users.py` (tidak ada
registrasi mandiri).

## Alur integrasi

Setelah file FASTA diunggah, frontend memanggil service backend secara berurutan
sampai deskripsi, lalu pohon dan literatur dijalankan **paralel** agar tidak
saling menunggu. Setiap tahap punya animasi loading sendiri:

1. `POST /analyse/analisis_atgc` — komposisi ATGC/GC dan penyimpanan analisis.
2. `POST /analyse/deskripsi` — BLAST + anotasi GenBank (menyimpan accession).
3. `POST /analyse/pohon` — MAFFT + IQ-TREE, dirender dengan D3.js.
4. `POST /analyse/literatur` — pencarian PubMed.

Langkah 3 dan 4 dimulai bersamaan setelah langkah 2 selesai.

Membuka analisis dari riwayat akan memuat ulang literatur terbaru memakai
`accession` yang tersimpan. Riwayat diambil dari `GET /analyse/riwayat`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
