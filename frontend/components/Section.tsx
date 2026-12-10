import type { ReactNode } from 'react';
import type { Stage } from '@/lib/types';

/** Pembungkus status tahap: animasi loading per service, hasil hanya setelah data tersedia. */
export default function Section<T>({
    stage,
    label,
    onRetry,
    idleText = 'Menunggu tahap sebelumnya selesai.',
    loadingText,
    children,
}: {
    stage: Stage<T>;
    label: string;
    onRetry?: () => void;
    idleText?: string;
    loadingText?: string;
    children: (data: T) => ReactNode;
}) {
    if (stage.status === 'idle') {
        return <div className="empty">{idleText}</div>;
    }

    if (stage.status === 'loading') {
        return (
            <div className="loading-box" role="status" aria-live="polite">
                <div className="spinner" aria-hidden="true" />
                <div>
                    <b>{loadingText ?? `Memproses ${label}…`}</b>
                    <div className="mono" style={{ marginTop: 2 }}>
                        {label} sedang dijalankan. Mohon tunggu.
                    </div>
                </div>
            </div>
        );
    }

    if (stage.status === 'error' || !stage.data) {
        return (
            <div className="err" role="alert">
                <span>{stage.error ?? 'Gagal memuat data'}</span>
                {onRetry && <button onClick={onRetry}>Coba lagi</button>}
            </div>
        );
    }

    return <>{children(stage.data)}</>;
}
