import type { ReactNode } from 'react';
import type { Stage } from '@/lib/types';

/** Pembungkus status tahap: tidak menampilkan hasil sebelum backend mengembalikannya. */
export default function Section<T>({ stage, label, onRetry, children }: { stage: Stage<T>; label: string; onRetry: () => void; children: (d: T) => ReactNode }) {
    if (stage.status === 'idle') return <div className="empty">Menunggu tahap sebelumnya selesai.</div>;
    if (stage.status === 'loading') return (
        <div role="status" aria-live="polite"><span className="mono">Menunggu respons backend: {label}…</span><div className="sk" /><div className="sk" style={{ width: '70%' }} /><div className="sk" style={{ width: '85%' }} /></div>
    );
    if (stage.status === 'error' || !stage.data) return (
        <div className="err" role="alert"><span>{stage.error ?? 'Gagal memuat data'}</span><button onClick={onRetry}>Coba lagi</button></div>
    );
    return <>{children(stage.data)}</>;
}