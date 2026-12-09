export interface TNode { id: number; label: string; len: number | null; children: TNode[]; x: number; y: number }

export function parseNewick(s: string): TNode {
    let i = 0;
    const node = (): TNode => {
        const n: TNode = { id: 0, label: '', len: null, children: [], x: 0, y: 0 };
        if (s[i] === '(') {
            i++;
            do { if (s[i] === ',') i++; n.children.push(node()); } while (s[i] === ',');
            if (s[i] !== ')') throw new Error('Newick tidak valid');
            i++;
        }
        let m = '';
        while (i < s.length && !',():;'.includes(s[i])) m += s[i++];
        n.label = m.trim().replace(/^'|'$/g, '');
        if (s[i] === ':') {
            i++; let l = '';
            while (i < s.length && !',();'.includes(s[i])) l += s[i++];
            const v = parseFloat(l); n.len = Number.isNaN(v) ? null : v;
        }
        return n;
    };
    return node();
}

/** Tata letak cladogram persegi: x = jarak kumulatif dari akar (atau kedalaman bila tanpa panjang cabang), y = urutan daun. */
export function layoutTree(root: TNode) {
    const nodes: TNode[] = [], leaves: TNode[] = [];
    const hasLen = (function f(n: TNode): boolean { return n.len !== null || n.children.some(f); })(root);
    (function walk(n: TNode, px: number, top: boolean) {
        n.id = nodes.length; nodes.push(n);
        n.x = top ? 0 : px + (hasLen ? n.len ?? 0 : 1);
        if (!n.children.length) { n.y = leaves.length; leaves.push(n); } else n.children.forEach(c => walk(c, n.x, false));
    })(root, 0, true);
    (function ys(n: TNode) {
        if (n.children.length) { n.children.forEach(ys); n.y = (n.children[0].y + n.children[n.children.length - 1].y) / 2; }
    })(root);
    return { root, nodes, leaves, hasLen, maxX: Math.max(0, ...leaves.map(l => l.x)) };
}