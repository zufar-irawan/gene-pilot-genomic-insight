'use client';
import { useState } from 'react';
import { useApp } from '@/lib/store';

function Cell({ label, value, sub }: { label: string; value?: string; sub?: string }) {
    if (!value) return null;
    return (
        <div>
            <span>{label}</span>
            <b>{value}</b>
            {sub && <div className="mono">{sub}</div>}
        </div>
    );
}

export default function SequenceInfo() {
    const { atgc, deskripsi } = useApp();
    const [show, setShow] = useState(false);
    const description = deskripsi.data;
    const atgcData = atgc.data;

    if (!description) {
        return <div className="empty">Data deskripsi belum tersedia.</div>;
    }

    return (
        <>
            <div className="kv">
                <Cell
                    label="Accession Number"
                    value={description.Accession}
                    sub={description.LOCUS ? `LOCUS ${description.LOCUS}` : undefined}
                />
                <Cell
                    label="Sequence Length"
                    value={atgcData ? `${atgcData.panjang_dna.toLocaleString('en-US')} bp` : undefined}
                />
                <Cell label="Source Organism" value={description.Organism} />
            </div>

            <div className="def"><span>Full Gene Definition</span>{description.Definition}</div>
            <div className="def"><span>Authors</span>{description.Authors}</div>

            {atgcData && (
                <button onClick={() => setShow((value) => !value)}>
                    {show ? 'Hide' : 'Show'} FASTA Stream
                </button>
            )}
            {atgcData && show && (
                <pre style={{ marginTop: 10 }}>{`>${description.Accession} ${description.Definition}\n${atgcData.dna}`}</pre>
            )}
        </>
    );
}
