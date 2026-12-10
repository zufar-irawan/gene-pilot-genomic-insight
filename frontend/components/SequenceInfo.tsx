'use client';
import { useState } from 'react';
import { useApp } from '@/lib/store';

function Cell({ label, value, sub }: { label: string; value?: string; sub?: string }) {
    if (!value) return null;
    return <div><span>{label}</span><b>{value}</b>{sub && <div className="mono">{sub}</div>}</div>;
}

export default function SequenceInfo() {
    const { nuc, phy, retry } = useApp();
    const [show, setShow] = useState(false);
    const p = phy.data, n = nuc.data;
    if (!n && !p) return <div className="empty">{nuc.status === 'error' ? nuc.error : 'Menunggu hasil analisis nukleotida…'}</div>;
    return (
        <>
            <div className="kv">
                <Cell label="Accession Number" value={p?.accession} sub={p?.version ? `Version ${p.version}` : undefined} />
                <Cell label="Sequence Length" value={n ? `${n.length.toLocaleString('en-US')} bp` : undefined} />
                <Cell label="Source Organism" value={p?.organism} />
            </div>
            {p?.description && <div className="def"><span>Full Gene Definition</span>{p.description}</div>}
            {p?.lineage && <div className="def"><span>Taxonomic Lineage</span><span className="mono" style={{ margin: 0 }}>{p.lineage}</span></div>}
            {phy.status === 'loading' && <div className="sk" />}
            {phy.status === 'error' && <div className="err" role="alert"><span>{phy.error}</span><button onClick={() => retry('phy')}>Coba lagi</button></div>}
            {n && <button onClick={() => setShow(v => !v)}>{show ? 'Hide' : 'Show'} FASTA Stream</button>}
            {n && show && <pre style={{ marginTop: 10 }}>{`>${n.header}\n${n.sequence}`}</pre>}
        </>
    );
}