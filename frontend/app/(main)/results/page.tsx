'use client';
import Link from 'next/link';
import GcChart from '@/components/GcChart';
import Literature from '@/components/Literature';
import NucleotideBars from '@/components/NucleotideBars';
import PhyloTree from '@/components/PhyloTree';
import SequenceInfo from '@/components/SequenceInfo';
import Section from '@/components/Section';
import { useApp } from '@/lib/store';
import type { PhylogenyResult } from '@/lib/types';

function PhyloBody({ p, fileName }: { p: PhylogenyResult; fileName: string }) {
    return (
        <>
            {p.newick ? <PhyloTree newick={p.newick} queryLabel={p.queryLabel} fileName={fileName} /> : <div className="empty">Backend tidak mengembalikan data pohon filogenetik.</div>}
            {p.hits.length ? (
                <>
                    <h3 style={{ margin: '20px 0 8px', fontSize: 15 }}>Similar sequences (NCBI BLAST)</h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table className="tbl"><thead><tr><th>Accession</th><th>Organism</th><th>Deskripsi</th><th>Identity</th><th>E-value</th></tr></thead>
                            <tbody>{p.hits.map(h => <tr key={h.accession}><td>{h.accession}</td><td>{h.organism}</td><td>{h.title}</td><td>{h.identityPercent != null ? `${h.identityPercent}%` : ''}</td><td>{h.evalue}</td></tr>)}</tbody></table>
                    </div>
                </>
            ) : <div className="empty" style={{ marginTop: 16 }}>Tidak ada sekuens serupa yang dikembalikan BLAST.</div>}
            {p.alignment && <details style={{ marginTop: 16 }}><summary>Alignment (MAFFT)</summary><pre style={{ marginTop: 8 }}>{p.alignment}</pre></details>}
        </>
    );
}

export default function ResultsPage() {
    const a = useApp();
    const { nuc, phy, lit, fileName, save, guest, allDone } = a;
    if (nuc.status === 'idle') return <div className="card empty">Belum ada analisis. <Link href="/analyze" style={{ color: 'var(--g)', fontWeight: 600 }}>Unggah file FASTA</Link> untuk memulai.</div>;
    const failed = [nuc, phy, lit].some(s => s.status === 'error');
    return (
        <>
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <div>
                    <span className="chip k">FASTA</span>{' '}
                    {allDone ? <span className="chip">✓ Analysis Complete{nuc.data?.elapsedSeconds ? ` (${nuc.data.elapsedSeconds}s)` : ''}</span>
                        : failed ? <span className="chip e">Analysis Failed</span> : <span className="chip w">Analysis in progress</span>}
                    <h1 style={{ margin: '8px 0 0', color: 'var(--g)', fontSize: 28 }}>{fileName} {phy.data && <span className="mono" style={{ background: 'var(--panel)', padding: '2px 8px', borderRadius: 4 }}>{phy.data.accession}</span>}</h1>
                </div>
                <div style={{ textAlign: 'right' }}>
                    {guest ? <><button disabled title="Login diperlukan untuk menyimpan">Save Analysis</button><div className="mono" style={{ marginTop: 6 }}>Mode tamu: hasil tidak dapat disimpan</div></>
                        : save.status === 'saved' ? <span className="chip">✓ Tersimpan</span>
                            : <button className="p" disabled={!allDone || save.status === 'saving'} onClick={() => void a.save_()}>{save.status === 'saving' ? 'Menyimpan…' : 'Save Analysis'}</button>}
                    {save.error && <div className="err" role="alert" style={{ marginTop: 8 }}>{save.error}</div>}
                </div>
            </div>
            <div className="grid">
                <div className="card"><h2>GC Content Ratio</h2><Section stage={nuc} label="Service 1" onRetry={() => a.retry('nuc')}>{n => <GcChart n={n} />}</Section></div>
                <div className="card"><h2>Nucleotide Distribution</h2><p className="sub">Bases count</p><Section stage={nuc} label="Service 1" onRetry={() => a.retry('nuc')}>{n => <NucleotideBars n={n} />}</Section></div>
                <div className="card" style={{ gridRow: 'span 3' }}><h2>Related Literature</h2><Section stage={lit} label="Service 3" onRetry={() => a.retry('lit')}>{d => <Literature data={d} />}</Section></div>
                <div className="card col2"><h2>Sequence Information</h2><SequenceInfo /></div>
                <div className="card col2"><h2>Phylogenetic Homology Cladogram</h2><Section stage={phy} label="Service 2" onRetry={() => a.retry('phy')}>{p => <PhyloBody p={p} fileName={fileName} />}</Section></div>
            </div>
        </>
    );
}