import type { NucleotideResult } from '@/lib/types';

const NT = { A: ['Adenine', '#c9f2e5'], T: ['Thymine', '#d3e4ff'], G: ['Guanine', '#a8ecd9'], C: ['Cytosine', '#dce3f0'] } as const;

export default function NucleotideBars({ n }: { n: NucleotideResult }) {
    return (
        <>
            {(Object.keys(NT) as (keyof typeof NT)[]).map(k => {
                const s = n.counts[k], [name, bg] = NT[k];
                return (
                    <div className="nt" key={k}>
                        <div className="r">
                            <span><b className="l" style={{ background: bg }}>{k}</b>{name}</span>
                            <span><b>{s.count.toLocaleString('en-US')} bp</b> <span className="mono">({s.percent}%)</span></span>
                        </div>
                        <div className="bar" role="img" aria-label={`${name} ${s.percent}%`}><i style={{ width: `${s.percent}%` }} /></div>
                    </div>
                );
            })}
        </>
    );
}