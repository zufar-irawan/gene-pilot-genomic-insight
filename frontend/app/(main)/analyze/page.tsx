'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/store';

const fmtBytes = (n: number) =>
    n < 1024
        ? `${n} B`
        : n < 1048576
            ? `${(n / 1024).toFixed(1)} KB`
            : `${(n / 1048576).toFixed(1)} MB`;

const STATUS = {
    idle: null,
    uploading: <span className="chip w">Memeriksa file…</span>,
    valid: <span className="chip">✓ Valid • Siap dianalisis</span>,
    invalid: <span className="chip e">Bukan FASTA valid</span>,
    error: <span className="chip e">Gagal</span>,
};

export default function AnalyzePage() {
    const { upload, pickFile, removeFile, start, running } = useApp();
    const router = useRouter();
    const input = useRef<HTMLInputElement>(null);
    const [over, setOver] = useState(false);
    const file = upload.file;
    const busy = upload.status === 'uploading' || running;

    const submit = () => {
        if (!file || upload.status !== 'valid' || running) return;
        void start();
        router.push('/results');
    };

    return (
        <>
            <div className="center">
                <h1>Upload DNA Sequence</h1>
                <p className="sub" style={{ maxWidth: 640, margin: '0 auto 24px', fontSize: 16 }}>
                    Analisis FASTA, FA, FAS, atau FNA untuk komposisi GC, distribusi nukleotida,
                    deskripsi sekuens, pohon filogenetik, dan literatur ilmiah.
                </p>
            </div>

            <div style={{ maxWidth: 800, margin: '0 auto' }}>
                <input
                    ref={input}
                    type="file"
                    accept=".fasta,.fa,.fna,.fas,.txt"
                    hidden
                    onChange={(event) => {
                        void pickFile(event.target.files?.[0]);
                        event.target.value = '';
                    }}
                />

                <div className="card">
                    <div
                        className={`drop ${over ? 'over' : ''}`}
                        onDragOver={(event) => {
                            event.preventDefault();
                            setOver(true);
                        }}
                        onDragLeave={() => setOver(false)}
                        onDrop={(event) => {
                            event.preventDefault();
                            setOver(false);
                            void pickFile(event.dataTransfer.files[0]);
                        }}
                    >
                        <h3 style={{ margin: '8px 0 4px' }}>Drag and drop your FASTA file here</h3>
                        <p className="sub">or browse from your local disk</p>
                        <button className="p" onClick={() => input.current?.click()} disabled={busy}>
                            Browse Files
                        </button>
                    </div>
                </div>

                {file && (
                    <div className="card fcard">
                        <div className="grow">
                            <b style={{ fontSize: 16 }}>{file.name}</b> {STATUS[upload.status]}
                            <div className="mono">
                                FASTA Nucleic Acid Sequence • {fmtBytes(file.size)}
                            </div>
                            {upload.status === 'uploading' && (
                                <div className="bar" style={{ marginTop: 8 }}>
                                    <i style={{ width: `${upload.progress * 100}%` }} />
                                </div>
                            )}
                            {upload.error && (
                                <div className="err" role="alert" style={{ marginTop: 10 }}>
                                    {upload.error}
                                </div>
                            )}
                        </div>
                        <button onClick={() => input.current?.click()} disabled={busy}>Replace</button>
                        <button onClick={removeFile} disabled={busy} aria-label="Hapus file">Hapus</button>
                    </div>
                )}

                <div className="center">
                    <button
                        className="p"
                        style={{ padding: '16px 40px', fontSize: 17 }}
                        disabled={!file || upload.status !== 'valid' || busy}
                        onClick={submit}
                    >
                        {busy ? 'Menjalankan pipeline…' : 'Start Analysis →'}
                    </button>
                    <p className="mono" style={{ marginTop: 10 }}>
                        Pipeline: ATGC → Deskripsi → Pohon + Literatur (paralel)
                    </p>
                </div>
            </div>
        </>
    );
}
