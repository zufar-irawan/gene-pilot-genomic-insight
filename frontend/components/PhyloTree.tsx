'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { layoutTree, parseNewick, type TNode } from '@/lib/newick';

const W = 860, L = 40, LW = 280, RH = 40;
const clamp = (k: number) => Math.min(6, Math.max(0.4, k));
const norm = (s: string) => s.toLowerCase().replace(/[_\s]+/g, ' ');
const isSupport = (n: TNode) => n.label !== '' && !Number.isNaN(Number(n.label));

export default function PhyloTree({ newick, queryLabel, fileName }: { newick: string; queryLabel?: string; fileName: string }) {
    const svgRef = useRef<SVGSVGElement>(null);
    const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
    const [t, setT] = useState({ k: 1, x: 0, y: 0 });
    const m = useMemo(() => { try { return layoutTree(parseNewick(newick.trim())); } catch { return null; } }, [newick]);

    useEffect(() => {
        const el = svgRef.current; if (!el) return;
        const h = (e: WheelEvent) => { e.preventDefault(); setT(p => ({ ...p, k: clamp(p.k * (e.deltaY < 0 ? 1.1 : 0.9)) })); };
        el.addEventListener('wheel', h, { passive: false });
        return () => el.removeEventListener('wheel', h);
    }, [m]);

    if (!m) return <div className="empty">Format Newick tidak dapat dibaca.</div>;
    const H = m.leaves.length * RH + 40, xs = (W - L - LW) / (m.maxX || 1);
    const px = (n: TNode) => L + n.x * xs, py = (n: TNode) => 24 + n.y * RH;

    const exportSvg = () => {
        const c = svgRef.current?.cloneNode(true) as SVGSVGElement | undefined; if (!c) return;
        c.querySelector('#tg')?.removeAttribute('transform');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([c.outerHTML], { type: 'image/svg+xml' }));
        a.download = `${fileName.replace(/\.\w+$/, '')}_tree.svg`; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };

    return (
        <>
            <div className="tbar">
                <button onClick={() => setT(p => ({ ...p, k: clamp(p.k * 1.25) }))} aria-label="Zoom in">+</button>
                <button onClick={() => setT(p => ({ ...p, k: clamp(p.k * 0.8) }))} aria-label="Zoom out">−</button>
                <button onClick={() => setT({ k: 1, x: 0, y: 0 })}>Reset</button>
                <button onClick={exportSvg}>Export SVG</button>
            </div>
            <p className="sub">Pohon IQ-TREE (Newick). Seret untuk menggeser, scroll untuk zoom, arahkan kursor ke node untuk detail.</p>
            <div className="tree">
                <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${W} ${H}`} width="100%" fontFamily="Inter, sans-serif" role="img" aria-label="Pohon filogenetik"
                    onPointerDown={e => { drag.current = { x: e.clientX, y: e.clientY, ox: t.x, oy: t.y }; e.currentTarget.setPointerCapture(e.pointerId); }}
                    onPointerMove={e => { const d = drag.current; if (!d) return; const s = W / e.currentTarget.getBoundingClientRect().width; setT(p => ({ ...p, x: d.ox + (e.clientX - d.x) * s, y: d.oy + (e.clientY - d.y) * s })); }}
                    onPointerUp={() => { drag.current = null; }}>
                    <g id="tg" transform={`translate(${t.x} ${t.y}) scale(${t.k})`}>
                        {m.leaves.filter(n => queryLabel && norm(n.label).includes(norm(queryLabel))).map(n => (
                            <rect key={`q${n.id}`} x={L - 10} y={py(n) - 17} width={W - L} height={34} rx={6} fill="#c9f2e5" />
                        ))}
                        <g stroke="#6b7280" strokeWidth="2" fill="none">
                            {m.nodes.filter(n => n.children.length).map(n => (
                                <g key={`e${n.id}`}>
                                    <path d={`M${px(n)} ${py(n.children[0])}V${py(n.children[n.children.length - 1])}`} />
                                    {n.children.map(c => <path key={c.id} d={`M${px(n)} ${py(c)}H${px(c)}`} />)}
                                </g>
                            ))}
                        </g>
                        {m.nodes.map(n => {
                            if (n.children.length) {
                                if (n === m.root) return null;
                                return (
                                    <g key={`n${n.id}`}>
                                        <circle cx={px(n)} cy={py(n)} r={4} fill="#0f5f4a"><title>{`Internal node${isSupport(n) ? `\nSupport: ${n.label}` : ''}${n.len !== null ? `\nBranch length: ${n.len}` : ''}`}</title></circle>
                                        {isSupport(n) && <text x={px(n) + 6} y={py(n) - 6} fontSize="10" fill="#0f5f4a" fontWeight="600">{n.label}</text>}
                                    </g>
                                );
                            }
                            const q = !!queryLabel && norm(n.label).includes(norm(queryLabel));
                            return (
                                <g key={`n${n.id}`}>
                                    <circle cx={px(n)} cy={py(n)} r={q ? 6 : 5} fill={q ? '#0f5f4a' : '#6b7280'}>
                                        <title>{`${n.label}${m.hasLen ? `\nRoot-to-tip distance: ${+n.x.toFixed(5)}` : ''}${n.len !== null ? `\nBranch length: ${n.len}` : ''}${q ? '\nQuery target' : ''}`}</title>
                                    </circle>
                                    <text x={px(n) + 12} y={py(n) + 5} fontSize="14" fill="#0b1b33" fontWeight={q ? 600 : 400}>{n.label.replace(/_/g, ' ')}{q ? ' — Query Target' : ''}</text>
                                </g>
                            );
                        })}
                        <text x="4" y={py(m.root) - 8} fontSize="11" fill="#51607a">Root</text>
                    </g>
                </svg>
            </div>
        </>
    );
}