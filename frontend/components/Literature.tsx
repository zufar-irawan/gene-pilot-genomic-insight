'use client';
import { useState } from 'react';
import type { LiteratureResult } from '@/lib/types';

export default function Literature({ data }: { data: LiteratureResult }) {
    const [q, setQ] = useState('');
    const term = q.toLowerCase();
    const items = data.articles.filter(a => !term || [a.title, (a.authors ?? []).join(' '), a.journal, a.abstract].join(' ').toLowerCase().includes(term));
    return (
        <>
            <span className="chip" style={{ float: 'right' }}>{data.articles.length} Found</span>
            <input className="lf" placeholder="Filter articles by term…" aria-label="Filter literatur" value={q} onChange={e => setQ(e.target.value)} />
            {!data.articles.length && <div className="empty" style={{ marginTop: 12 }}>Backend tidak mengembalikan literatur untuk deskripsi ini.</div>}
            {!!data.articles.length && !items.length && <div className="empty" style={{ marginTop: 12 }}>Tidak ada artikel yang cocok dengan filter.</div>}
            {items.map(a => (
                <article className="lit" key={a.pmid}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><span className="mono">{a.journal}</span><b className="mono">{a.year}</b></div>
                    <h4>{a.title}</h4>
                    {!!a.authors?.length && <div className="mono" style={{ color: 'var(--g)' }}>{a.authors.join(', ')}</div>}
                    {a.abstract && <p>{a.abstract}</p>}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span className="mono">PMID: {a.pmid}</span>
                        {/^\d+$/.test(a.pmid) && <a href={`https://pubmed.ncbi.nlm.nih.gov/${a.pmid}/`} target="_blank" rel="noopener noreferrer">Read Paper ↗</a>}
                    </div>
                </article>
            ))}
        </>
    );
}