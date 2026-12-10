'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import GcChart from '@/components/GcChart';
import Literature from '@/components/Literature';
import NucleotideBars from '@/components/NucleotideBars';
import PhyloTree from '@/components/PhyloTree';
import SequenceInfo from '@/components/SequenceInfo';
import Section from '@/components/Section';
import { useApp } from '@/lib/store';
import type { PohonResult, Stage, StageKey } from '@/lib/types';

const STEPS: { key: StageKey; service: string; label: string }[] = [
    { key: 'atgc', service: 'Service 1', label: 'Analisis ATGC' },
    { key: 'deskripsi', service: 'Service 2a', label: 'Deskripsi Sekuens' },
    { key: 'pohon', service: 'Service 2b', label: 'Pohon Filogenetik' },
    { key: 'literatur', service: 'Service 3', label: 'Literatur' },
];

function PipelineSteps() {
    const app = useApp();

    return (
        <div className="steps" aria-label="Status pipeline analisis">
            {STEPS.map((step, index) => {
                const stage: Stage<unknown> = app[step.key];
                return (
                    <div className={`step ${stage.status}`} key={step.key}>
                        <div className="step-dot">
                            {stage.status === 'loading' ? (
                                <span className="spinner sm" aria-hidden="true" />
                            ) : stage.status === 'done' ? (
                                '✓'
                            ) : stage.status === 'error' ? (
                                '!'
                            ) : (
                                index + 1
                            )}
                        </div>
                        <div>
                            <div className="mono">{step.service}</div>
                            <b>{step.label}</b>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function PhyloBody({ pohon, fileName }: { pohon: PohonResult; fileName: string }) {
    return (
        <>
            {pohon.newick ? (
                <PhyloTree newick={pohon.newick} queryLabel="QUERY" fileName={fileName} />
            ) : (
                <div className="empty">Backend tidak mengembalikan data pohon filogenetik.</div>
            )}

            <div className="mono" style={{ marginTop: 12 }}>
                {[
                    pohon.model && `Model: ${pohon.model}`,
                    pohon.jumlah_sekuens && `${pohon.jumlah_sekuens} sekuens`,
                    pohon.parameter?.bootstrap && `Bootstrap: ${pohon.parameter.bootstrap}`,
                ]
                    .filter(Boolean)
                    .join(' • ')}
            </div>

            {pohon.sekuens_dipakai?.length ? (
                <>
                    <h3 style={{ margin: '20px 0 8px', fontSize: 15 }}>Similar sequences (BLAST)</h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table className="tbl">
                            <thead>
                                <tr>
                                    <th>Accession</th>
                                    <th>Species</th>
                                    <th>Identity</th>
                                    <th>Coverage</th>
                                    <th>E-value</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pohon.sekuens_dipakai.map((sequence) => (
                                    <tr key={sequence.accession}>
                                        <td>{sequence.accession}</td>
                                        <td>{sequence.spesies}</td>
                                        <td>{(sequence.identity * 100).toFixed(1)}%</td>
                                        <td>{(sequence.coverage * 100).toFixed(1)}%</td>
                                        <td>{sequence.evalue}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </>
            ) : (
                <div className="empty" style={{ marginTop: 16 }}>
                    Tidak ada data sekuens pembanding pada hasil pohon.
                </div>
            )}
        </>
    );
}

export default function ResultsPage() {
    const app = useApp();
    const router = useRouter();
    const { atgc, deskripsi, pohon, literatur, fileName, upload, analysisId } = app;

    if (app.historyLoading) {
        return (
            <div className="card loading-box" role="status" aria-live="polite">
                <div className="spinner" aria-hidden="true" />
                <div>
                    <b>Memuat analisis tersimpan…</b>
                    <div className="mono" style={{ marginTop: 2 }}>
                        Data dari database akan langsung ditampilkan begitu siap.
                    </div>
                </div>
            </div>
        );
    }

    if (app.historyError) {
        return (
            <div className="card">
                <div className="err" role="alert">
                    <span>{app.historyError}</span>
                    <button onClick={() => router.push('/analyses')}>
                        Kembali ke riwayat
                    </button>
                </div>
            </div>
        );
    }

    if (atgc.status === 'idle' && !fileName && !app.running) {
        return (
            <div className="card empty">
                Belum ada analisis.{' '}
                <Link href="/analyze" style={{ color: 'var(--g)', fontWeight: 600 }}>
                    Unggah file FASTA
                </Link>{' '}
                untuk memulai.
            </div>
        );
    }

    const statusChip = app.allDone
        ? <span className="chip">✓ Analysis Complete</span>
        : app.hasError
            ? <span className="chip e">Sebagian tahap gagal</span>
            : app.running || atgc.status === 'loading'
                ? <span className="chip w"><span className="spinner xs" aria-hidden="true" /> Analysis in progress</span>
                : <span className="chip w">Analysis in progress</span>;

    return (
        <>
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <div>
                    <span className="chip k">FASTA</span>{' '}
                    {statusChip}
                    <h1 style={{ margin: '8px 0 0', color: 'var(--g)', fontSize: 28 }}>
                        {fileName || 'Analisis tanpa nama'}{' '}
                        {deskripsi.data?.Accession && (
                            <span className="mono" style={{ background: 'var(--panel)', padding: '2px 8px', borderRadius: 4 }}>
                                {deskripsi.data.Accession}
                            </span>
                        )}
                    </h1>
                    <div className="mono" style={{ marginTop: 6 }}>
                        {analysisId ? `Analysis ID ${analysisId} • tersimpan otomatis` : 'Menyiapkan analisis…'}
                    </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <button onClick={() => router.push('/analyses')}>Riwayat Analisis</button>
                    <button className="p" onClick={() => router.push('/analyze')}>Analisis Baru →</button>
                </div>
            </div>

            <div className="card">
                <h2 style={{ marginBottom: 12 }}>Pipeline Progress</h2>
                <PipelineSteps />
                {upload.status === 'uploading' && (
                    <div style={{ marginTop: 14 }}>
                        <div className="mono">Mengunggah file FASTA… {Math.round(upload.progress * 100)}%</div>
                        <div className="bar" style={{ marginTop: 6 }}>
                            <i style={{ width: `${upload.progress * 100}%` }} />
                        </div>
                    </div>
                )}
            </div>

            <div className="grid">
                <div className="card">
                    <h2>GC Content Ratio</h2>
                    <Section
                        stage={atgc}
                        label="Analisis ATGC"
                        onRetry={upload.file ? () => app.retry('atgc') : undefined}
                        idleText="Menunggu berkas FASTA diunggah."
                    >
                        {(data) => <GcChart n={data} />}
                    </Section>
                </div>

                <div className="card">
                    <h2>Nucleotide Distribution</h2>
                    <p className="sub">Bases count</p>
                    <Section
                        stage={atgc}
                        label="Analisis ATGC"
                        onRetry={upload.file ? () => app.retry('atgc') : undefined}
                        idleText="Menunggu berkas FASTA diunggah."
                    >
                        {(data) => <NucleotideBars n={data} />}
                    </Section>
                </div>

                <div className="card" style={{ gridRow: 'span 3' }}>
                    <h2>Related Literature</h2>
                    <p className="sub">Diminta ulang setiap riwayat dibuka agar tetap terbaru.</p>
                    <Section
                        stage={literatur}
                        label="Literatur PubMed"
                        onRetry={deskripsi.data ? () => app.retry('literatur') : undefined}
                        idleText="Menunggu deskripsi sekuens selesai."
                    >
                        {(data) => <Literature data={data} />}
                    </Section>
                </div>

                <div className="card col2">
                    <h2>Sequence Information</h2>
                    <Section
                        stage={deskripsi}
                        label="Deskripsi Sekuens"
                        onRetry={atgc.data ? () => app.retry('deskripsi') : undefined}
                        idleText="Menunggu hasil analisis ATGC selesai."
                    >
                        {() => <SequenceInfo />}
                    </Section>
                </div>

                <div className="card col2">
                    <h2>Phylogenetic Homology Cladogram</h2>
                    <Section
                        stage={pohon}
                        label="Pohon Filogenetik"
                        onRetry={
                            deskripsi.data?.Blast_Record?.alignments.length
                                ? () => app.retry('pohon')
                                : undefined
                        }
                        idleText={
                            deskripsi.status === 'done'
                                ? 'Hasil pohon tidak tersimpan pada analisis ini.'
                                : 'Menunggu deskripsi sekuens selesai.'
                        }
                    >
                        {(data) => <PhyloBody pohon={data} fileName={fileName} />}
                    </Section>
                </div>
            </div>
        </>
    );
}
