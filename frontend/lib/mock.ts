// HANYA UNTUK DEMO (NEXT_PUBLIC_DEMO=1). Bukan data ilmiah nyata.
import type { Api, SavedAnalysis } from './types';

const wait = (ms: number) => new Promise(r => setTimeout(r, ms));
const SEQ = 'ATGGATTTATCTGCTCTTCGCGTTGAAGAAGTACAAAATGTCATTAATGCTATGCAGAAAATCTTAGAGTGTCCC';
const pct = (n: number, t: number) => +((n / t) * 100).toFixed(1);
const saved: (SavedAnalysis & { createdAt: string })[] = [];

export const mockApi: Api = {
    async login() { await wait(300); return { token: 'demo', user: { name: 'Demo User', title: 'Akun demo', email: 'demo@example.org' } }; },
    async validateFasta(file, onProgress) {
        for (let i = 1; i <= 4; i++) { await wait(120); onProgress(i / 4); }
        const t = await file.text();
        if (!t.startsWith('>')) return { valid: false, filename: file.name, sizeBytes: file.size, error: 'Baris header FASTA (diawali ">") tidak ditemukan.' };
        return { valid: true, uploadId: 'demo', filename: file.name, sizeBytes: file.size, lengthBp: SEQ.length };
    },
    async nucleotide() {
        await wait(700);
        const c = (b: string) => [...SEQ].filter(x => x === b).length, L = SEQ.length;
        const s = (b: string) => ({ count: c(b), percent: pct(c(b), L) });
        const gc = c('G') + c('C'), at = c('A') + c('T');
        return { header: 'demo_sequence', sequence: SEQ, isValidDna: true, length: L, counts: { A: s('A'), T: s('T'), G: s('G'), C: s('C') }, gc: { count: gc, percent: pct(gc, L) }, at: { count: at, percent: pct(at, L) } };
    },
    async phylogeny() {
        await wait(1200);
        return {
            accession: 'DEMO_000001', version: '1', description: 'DEMO: contoh deskripsi sekuens (bukan hasil Entrez)', organism: 'Demo organism', lineage: 'Demo; Lineage; Placeholder',
            hits: [{ accession: 'DEMO_A', title: 'Demo hit A', organism: 'Pan troglodytes', identityPercent: 99, evalue: 0 }, { accession: 'DEMO_B', title: 'Demo hit B', organism: 'Mus musculus', identityPercent: 88, evalue: 1e-40 }],
            alignment: '>demo_query\nATGGATTT\n>DEMO_A\nATGGATTT', queryLabel: 'Homo_sapiens',
            newick: '((((Homo_sapiens:0.01,Pan_troglodytes:0.012)94:0.02,Gorilla_gorilla:0.019)98:0.02,Pongo_abelii:0.038)99:0.03,Macaca_mulatta:0.065,Mus_musculus:0.184);',
        };
    },
    async literature() {
        await wait(600);
        return { articles: [{ pmid: 'DEMO-1', title: 'Demo article one', authors: ['Author A', 'Author B'], year: 2023, journal: 'Demo Journal', abstract: 'Abstrak demo.' }, { pmid: 'DEMO-2', title: 'Demo article two', authors: ['Author C'], year: 2022, journal: 'Demo Journal' }] };
    },
    async saveAnalysis(p) { await wait(600); const id = `demo-${saved.length + 1}`; saved.push({ ...p, id, createdAt: new Date().toISOString() }); return { id }; },
    async listAnalyses({ q }) {
        await wait(200);
        const items = saved.filter(s => (s.filename + s.phylogeny.accession).toLowerCase().includes(q.toLowerCase()))
            .map(s => ({ id: s.id, filename: s.filename, organism: s.phylogeny.organism, accession: s.phylogeny.accession, lengthBp: s.nucleotide.length, createdAt: s.createdAt }));
        return { items, total: items.length, pageSize: 5 };
    },
    async getAnalysis(id) { const s = saved.find(x => x.id === id); if (!s) throw new Error('Analisis tidak ditemukan'); return s; },
    async downloadReport() { throw new Error('Laporan PDF tidak tersedia pada mode demo'); },
};