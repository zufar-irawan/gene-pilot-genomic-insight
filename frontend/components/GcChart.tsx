import type { NucleotideResult } from '@/lib/types';
const num = (n: number) => n.toLocaleString('en-US');

export default function GcChart({ n }: { n: NucleotideResult }) {
    const C = 2 * Math.PI * 70, a = (n.gc.percent / 100) * C;
    return (
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
            <svg width="170" height="170" viewBox="0 0 180 180" role="img" aria-label={`GC ${n.gc.percent}% dan AT ${n.at.percent}%`}>
                <circle cx="90" cy="90" r="70" fill="none" stroke="var(--g2)" strokeWidth="20" />
                <circle cx="90" cy="90" r="70" fill="none" stroke="var(--g)" strokeWidth="20" strokeDasharray={`${a} ${C - a}`} transform="rotate(-90 90 90)" />
                <text x="90" y="86" textAnchor="middle" fontSize="11" fill="#51607a">GC TOTAL</text>
                <text x="90" y="110" textAnchor="middle" fontSize="28" fontWeight="700" fill="#0b1b33">{n.gc.percent}%</text>
            </svg>
            <div style={{ flex: 1, minWidth: 150 }}>
                <div className="def"><span><i style={{ color: 'var(--g)' }}>●</i> GC Fractions</span><b>{num(n.gc.count)} bp ({n.gc.percent}%)</b></div>
                <div className="def"><span><i style={{ color: 'var(--g2)' }}>●</i> AT Fractions</span><b>{num(n.at.count)} bp ({n.at.percent}%)</b></div>
                <span className="mono">{n.isValidDna ? 'Sekuens DNA valid' : 'Sekuens mengandung karakter non-DNA'} • {num(n.length)} bp</span>
            </div>
        </div>
    );
}