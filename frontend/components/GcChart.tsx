import type { AnalisisAtgcResult } from '@/lib/types';

const num = (n: number) => n.toLocaleString('en-US');

export default function GcChart({ n }: { n: AnalisisAtgcResult }) {
    const gcCount = n.jumlah_g + n.jumlah_c;
    const atCount = n.jumlah_a + n.jumlah_t;
    const circumference = 2 * Math.PI * 70;
    const arc = (n.gc_konten / 100) * circumference;
    const valid = gcCount + atCount === n.panjang_dna;

    return (
        <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
            <svg width="170" height="170" viewBox="0 0 180 180" role="img" aria-label={`GC ${n.gc_konten}% dan AT ${n.at_konten}%`}>
                <circle cx="90" cy="90" r="70" fill="none" stroke="var(--g2)" strokeWidth="20" />
                <circle cx="90" cy="90" r="70" fill="none" stroke="var(--g)" strokeWidth="20" strokeDasharray={`${arc} ${circumference - arc}`} transform="rotate(-90 90 90)" />
                <text x="90" y="86" textAnchor="middle" fontSize="11" fill="#51607a">GC TOTAL</text>
                <text x="90" y="110" textAnchor="middle" fontSize="28" fontWeight="700" fill="#0b1b33">{n.gc_konten.toFixed(1)}%</text>
            </svg>
            <div style={{ flex: 1, minWidth: 150 }}>
                <div className="def"><span><i style={{ color: 'var(--g)' }}>●</i> GC Fractions</span><b>{num(gcCount)} bp ({n.gc_konten.toFixed(1)}%)</b></div>
                <div className="def"><span><i style={{ color: 'var(--g2)' }}>●</i> AT Fractions</span><b>{num(atCount)} bp ({n.at_konten.toFixed(1)}%)</b></div>
                <span className="mono">
                    {valid ? 'Sekuens DNA valid' : 'Sekuens mengandung basa ambigu'} • {num(n.panjang_dna)} bp
                </span>
            </div>
        </div>
    );
}
