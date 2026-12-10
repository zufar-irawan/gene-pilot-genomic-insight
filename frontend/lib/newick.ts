export interface TNode {
    label: string;
    len: number | null;
    children: TNode[];
}

export function parseNewick(s: string): TNode {
    let i = 0;
    const node = (): TNode => {
        const n: TNode = { label: '', len: null, children: [] };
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
