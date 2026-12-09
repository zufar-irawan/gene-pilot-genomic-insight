'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/store';

const fmtBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);
const STATUS = { uploading: null, valid: <span className="chip">✓ Validated • Ready</span>, invalid: <span className="chip e">Bukan FASTA valid</span>, error: <span className="chip e">Gagal</span>, idle: null };

export default function AnalyzePage() {
    const { upload: u, pickFile, removeFile, start } = useApp();
    const router = useRouter();
    const input = useRef<HTMLInputElement>(null);
    const [over, setOver] = useState(false);
    const f = u.file, busy = u.status === 'uploading';

    return (
        <>
            <div className="center">
                <h1>Upload DNA Sequence</h1>
                <p className="sub" style={{ maxWidth: 640, margin: '0 auto 24px', fontSize: 16 }}>Analyze FASTA, FA, or FNA files for GC composition, nucleotide distribution, sequence taxonomy, and phylogenetic lineage.</p>
            </div>
            <div style={{ maxWidth: 800, margin: '0 auto' }}>
                <input ref={input} type="file" accept=".fasta,.fa,.fna,.fas,.txt" hidden onChange={e => { void pickFile(e.target.files?.[0]); e.target.value = ''; }} />
                <div className="card">
                    <div className={`drop ${over ? 'over' : ''}`}
                        onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
                        onDrop={e => { e.preventDefault(); setOver(false); void pickFile(e.dataTransfer.files[0]); }}>
                        <h3 style={{ margin: '8px 0 4px' }}>Drag and drop your FASTA file here</h3>
                        <p className="sub">or browse from your local disk</p>
                        <button className="p" onClick={() => input.current?.click()} disabled={busy}>Browse Files</button>
                    </div>
                </div>
                {f && (
                    <div className="card fcard">
                        <div className="grow">
                            <b style={{ fontSize: 16 }}>{f.name}</b> {STATUS[u.status]}
                            <div className="mono">FASTA Nucleic Acid Sequence • {fmtBytes(f.size)}{u.info?.lengthBp ? ` (${u.info.lengthBp.toLocaleString('en-US')} bp)` : ''}</div>
                            {busy && <div className="bar" style={{ marginTop: 8 }}><i style={{ width: `${u.progress * 100}%` }} /></div>}
                            {u.error && <div className="err" role="alert" style={{ marginTop: 10 }}>{u.error}</div>}
                        </div>
                        <button onClick={() => input.current?.click()} disabled={busy}>Replace</button>
                        <button onClick={removeFile} disabled={busy} aria-label="Hapus file">Hapus</button>
                    </div>
                )}
                <div className="center">
                    <button className="p" style={{ padding: '16px 40px', fontSize: 17 }} disabled={u.status !== 'valid'} onClick={() => { start(); router.push('/results'); }}>Start Analysis →</button>
                </div>
            </div>
        </>
    );
}