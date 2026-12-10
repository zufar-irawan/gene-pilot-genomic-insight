'use client';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getApi } from '@/lib/api';
import { useApp } from '@/lib/store';
import type { RiwayatItem } from '@/lib/types';

const PAGE_SIZE = 5;

export default function AnalysesList() {
    const router = useRouter();
    const { loadSaved } = useApp();
    const [page, setPage] = useState(1);
    const [query, setQuery] = useState('');
    const [tick, setTick] = useState(0);
    const [opening, setOpening] = useState<string | null>(null);
    const [state, setState] = useState<{
        status: 'loading' | 'done' | 'error';
        items: RiwayatItem[];
        error: string;
    }>({ status: 'loading', items: [], error: '' });

    useEffect(() => {
        let alive = true;

        (async () => {
            try {
                const items = await (await getApi()).riwayat();
                if (alive) setState({ status: 'done', items, error: '' });
            } catch (error) {
                if (alive) {
                    setState({
                        status: 'error',
                        items: [],
                        error: error instanceof Error ? error.message : 'Gagal memuat riwayat',
                    });
                }
            }
        })();

        return () => {
            alive = false;
        };
    }, [tick]);

    const reload = () => {
        setState((prev) => ({ ...prev, status: 'loading', error: '' }));
        setTick((value) => value + 1);
    };

    const filtered = useMemo(() => {
        const term = query.trim().toLowerCase();
        if (!term) return state.items;
        return state.items.filter((item) =>
            [item.filename, item.definition, item.organism, item.accession]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .includes(term),
        );
    }, [state.items, query]);

    const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const currentPage = Math.min(page, pages);
    const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    const reopen = async (id: string) => {
        setOpening(id);
        try {
            await loadSaved(id);
            router.push('/results');
        } catch (error) {
            alert(error instanceof Error ? error.message : 'Gagal membuka analisis');
        } finally {
            setOpening(null);
        }
    };

    return (
        <>
            <input
                className="lf"
                placeholder="Filter by accession, file name, or organism…"
                aria-label="Filter analisis"
                value={query}
                onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                }}
                style={{ marginBottom: 12 }}
            />

            <div className="card">
                {state.status === 'loading' && !state.items.length && (
                    <>
                        <div className="sk" />
                        <div className="sk" />
                        <div className="sk" />
                    </>
                )}

                {state.status === 'error' && (
                    <div className="err" role="alert">
                        <span>{state.error}</span>
                        <button onClick={reload}>Coba lagi</button>
                    </div>
                )}

                {state.status === 'done' && !state.items.length && (
                    <div className="empty">Belum ada analisis tersimpan.</div>
                )}

                {!!state.items.length && !filtered.length && (
                    <div className="empty">Tidak ada analisis yang cocok dengan filter.</div>
                )}

                {visible.map((item) => (
                    <div className="row" key={item.id}>
                        <div className="grow">
                            <b style={{ fontFamily: 'ui-serif, Georgia, serif' }}>
                                {item.filename ?? 'Tanpa nama file'}
                            </b>{' '}
                            <span className="chip">Analyzed</span>
                            <div className="mono">
                                {[
                                    item.organism,
                                    item.accession && `Acc: ${item.accession}`,
                                    item.sekuens?.panjang && `${item.sekuens.panjang.toLocaleString('en-US')} bp`,
                                    new Date(item.created_at).toLocaleString('id-ID'),
                                ]
                                    .filter(Boolean)
                                    .join(' • ')}
                            </div>
                            {item.definition && (
                                <div className="mono" style={{ marginTop: 2 }}>
                                    {item.definition}
                                </div>
                            )}
                        </div>
                        <button
                            className="p"
                            onClick={() => void reopen(item.id)}
                            disabled={!!opening}
                        >
                            {opening === item.id ? (
                                <>
                                    <span className="spinner xs" aria-hidden="true" /> Membuka…
                                </>
                            ) : (
                                'Reopen Analysis →'
                            )}
                        </button>
                    </div>
                ))}

                {filtered.length > PAGE_SIZE && (
                    <div className="pg">
                        <span className="mono" style={{ marginRight: 'auto' }}>
                            Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                            {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} analyses
                        </span>
                        <button disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
                        {Array.from({ length: pages }, (_, index) => (
                            <button
                                key={index}
                                className={index + 1 === currentPage ? 'on' : ''}
                                onClick={() => setPage(index + 1)}
                            >
                                {index + 1}
                            </button>
                        ))}
                        <button disabled={currentPage >= pages} onClick={() => setPage(currentPage + 1)}>Next</button>
                    </div>
                )}
            </div>
        </>
    );
}
