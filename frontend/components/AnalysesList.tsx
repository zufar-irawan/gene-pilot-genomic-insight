'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getApi } from '@/lib/api';
import { useApp } from '@/lib/store';
import type { AnalysisList } from '@/lib/types';

export default function AnalysesList() {
    const router = useRouter();
    const { guest, loadSaved } = useApp();
    const [page, setPage] = useState(1);
    const [q, setQ] = useState('');
    const [state, setState] = useState<{ status: 'loading' | 'done' | 'error'; data: AnalysisList | null; error: string }>({ status: 'loading', data: null, error: '' });
    const [tick, setTick] = useState(0);

    useEffect(() => {
        if (guest) return;
        let live = true;
        const t = setTimeout(async () => {
            setState(s => ({ ...s, status: 'loading' }));
            try { const data = await (await getApi()).listAnalyses({ page, q }); if (live) setState({ status: 'done', data, error: '' }); }
            catch (e) { if (live) setState({ status: 'error', data: null, error: e instanceof Error ? e.message : 'Gagal memuat' }); }
        }, q ? 300 : 0);
        return () => { live = false; clearTimeout(t); };
    }, [page, q, tick, guest]);

    if (guest) return <div className="empty">Mode tamu: riwayat analisis tidak tersedia. Masuk dengan akun untuk menyimpan analisis.</div>;

    const reopen = async (id: string) => { try { await loadSaved(id); router.push('/results'); } catch (e) { alert(e instanceof Error ? e.message : 'Gagal membuka analisis'); } };
    const pdf = async (id: string) => {
        try {
            const blob = await (await getApi()).downloadReport(id);
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `gene-pilot-${id}.pdf`; a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        } catch (e) { alert(e instanceof Error ? e.message : 'Gagal mengunduh'); }
    };

    const d = state.data;
    const pages = d ? Math.ceil(d.total / d.pageSize) : 0;
    return (
        <>
            <input className="lf" placeholder="Filter by accession, file name, or organism…" aria-label="Filter analisis" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} style={{ marginBottom: 12 }} />
            <div className="card">
                {state.status === 'loading' && !d && <><div className="sk" /><div className="sk" /><div className="sk" /></>}
                {state.status === 'error' && <div className="err" role="alert"><span>{state.error}</span><button onClick={() => setTick(t => t + 1)}>Coba lagi</button></div>}
                {d && !d.items.length && <div className="empty">Belum ada analisis tersimpan.</div>}
                {d?.items.map(a => (
                    <div className="row" key={a.id}>
                        <div className="grow">
                            <b style={{ fontFamily: 'ui-serif, Georgia, serif' }}>{a.filename}</b> <span className="chip">Analyzed</span>
                            <div className="mono">{[a.organism, a.accession && `Acc: ${a.accession}`, a.lengthBp && `${a.lengthBp.toLocaleString('en-US')} bp`, new Date(a.createdAt).toLocaleString('id-ID')].filter(Boolean).join(' • ')}</div>
                        </div>
                        <button onClick={() => pdf(a.id)}>Download PDF</button>
                        <button className="p" onClick={() => reopen(a.id)}>Reopen Analysis →</button>
                    </div>
                ))}
                {d && d.total > 0 && (
                    <div className="pg">
                        <span className="mono" style={{ marginRight: 'auto' }}>Showing {(page - 1) * d.pageSize + 1}–{Math.min(page * d.pageSize, d.total)} of {d.total} analyses</span>
                        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                        {Array.from({ length: pages }, (_, i) => <button key={i} className={i + 1 === page ? 'on' : ''} onClick={() => setPage(i + 1)}>{i + 1}</button>)}
                        <button disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
                    </div>
                )}
            </div>
        </>
    );
}