import type { AnalisisAtgcResult } from '@/lib/types';

const NT = {
    A: ['Adenine', '#c9f2e5'],
    T: ['Thymine', '#d3e4ff'],
    G: ['Guanine', '#a8ecd9'],
    C: ['Cytosine', '#dce3f0'],
} as const;

const countOf = (n: AnalisisAtgcResult, base: keyof typeof NT) => {
    if (base === 'A') return n.jumlah_a;
    if (base === 'T') return n.jumlah_t;
    if (base === 'G') return n.jumlah_g;
    return n.jumlah_c;
};

export default function NucleotideBars({ n }: { n: AnalisisAtgcResult }) {
    const total = n.panjang_dna || 1;

    return (
        <>
            {(Object.keys(NT) as (keyof typeof NT)[]).map((base) => {
                const count = countOf(n, base);
                const percent = (count / total) * 100;
                const [name, background] = NT[base];

                return (
                    <div className="nt" key={base}>
                        <div className="r">
                            <span><b className="l" style={{ background }}>{base}</b>{name}</span>
                            <span><b>{count.toLocaleString('en-US')} bp</b> <span className="mono">({percent.toFixed(1)}%)</span></span>
                        </div>
                        <div className="bar" role="img" aria-label={`${name} ${percent.toFixed(1)}%`}>
                            <i style={{ width: `${percent}%` }} />
                        </div>
                    </div>
                );
            })}
        </>
    );
}
