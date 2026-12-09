'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { getApi, setToken } from './api';
import type { LiteratureResult, NucleotideResult, PhylogenyResult, Stage, StageKey, User, ValidateResponse } from './types';

interface Upload { status: 'idle' | 'uploading' | 'valid' | 'invalid' | 'error'; file: File | null; progress: number; info: ValidateResponse | null; error: string | null }
interface SaveState { status: 'idle' | 'saving' | 'saved' | 'error'; error: string | null }
interface State {
    ready: boolean; user: User | null; guest: boolean; fileName: string; analysisId: string | null;
    upload: Upload; nuc: Stage<NucleotideResult>; phy: Stage<PhylogenyResult>; lit: Stage<LiteratureResult>; save: SaveState;
}
const none = <T,>(): Stage<T> => ({ status: 'idle', data: null, error: null });
const noUpload: Upload = { status: 'idle', file: null, progress: 0, info: null, error: null };
const initial: State = { ready: false, user: null, guest: false, fileName: '', analysisId: null, upload: noUpload, nuc: none(), phy: none(), lit: none(), save: { status: 'idle', error: null } };
const msg = (e: unknown) => (e instanceof Error ? e.message : 'Terjadi kesalahan');

interface Ctx extends State {
    allDone: boolean;
    login(u: string, p: string): Promise<void>;
    enterGuest(): void;
    logout(): void;
    pickFile(f: File | undefined): Promise<void>;
    removeFile(): void;
    start(): void;
    retry(k: StageKey): void;
    save_(): Promise<void>;
    loadSaved(id: string): Promise<void>;
}
const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => { const c = useContext(AppCtx); if (!c) throw new Error('useApp di luar AppProvider'); return c; };

export function AppProvider({ children }: { children: ReactNode }) {
    const [s, setS] = useState<State>(initial);
    const ref = useRef(s); ref.current = s;
    const patch = (p: Partial<State>) => setS(prev => ({ ...prev, ...p }));

    useEffect(() => {
        try {
            const raw = sessionStorage.getItem('gp-session');
            if (raw) { const j = JSON.parse(raw); setToken(j.token ?? null); setS(p => ({ ...p, user: j.user, guest: !!j.guest, ready: true })); return; }
        } catch { /* sesi rusak: abaikan */ }
        setS(p => ({ ...p, ready: true }));
    }, []);

    const run = useCallback(async (from: StageKey, uploadId: string, phyData: PhylogenyResult | null) => {
        const api = await getApi();
        const order: StageKey[] = ['nuc', 'phy', 'lit'];
        let phy = phyData;
        const set = (k: StageKey, st: Stage<unknown>) => setS(p => ({ ...p, [k]: st }) as State);
        for (const k of order.slice(order.indexOf(from))) {
            set(k, { status: 'loading', data: null, error: null });
            try {
                let data: unknown;
                if (k === 'nuc') data = await api.nucleotide(uploadId);
                else if (k === 'phy') { phy = await api.phylogeny(uploadId); data = phy; }
                else { if (!phy) throw new Error('Deskripsi sekuens belum tersedia'); data = await api.literature(phy.description); }
                set(k, { status: 'done', data, error: null });
            } catch (e) { set(k, { status: 'error', data: null, error: msg(e) }); return; }
        }
    }, []);

    const value: Ctx = {
        ...s,
        allDone: s.nuc.status === 'done' && s.phy.status === 'done' && s.lit.status === 'done',
        async login(u, p) {
            const r = await (await getApi()).login(u, p);
            setToken(r.token); sessionStorage.setItem('gp-session', JSON.stringify({ token: r.token, user: r.user, guest: false }));
            patch({ user: r.user, guest: false });
        },
        enterGuest() {
            const user = { name: 'Guest Researcher', title: 'Mode tamu' };
            sessionStorage.setItem('gp-session', JSON.stringify({ user, guest: true })); patch({ user, guest: true });
        },
        logout() { setToken(null); sessionStorage.removeItem('gp-session'); setS({ ...initial, ready: true }); },
        async pickFile(file) {
            if (!file) return;
            patch({ upload: { status: 'uploading', file, progress: 0, info: null, error: null } });
            try {
                const info = await (await getApi()).validateFasta(file, p => setS(prev => ({ ...prev, upload: { ...prev.upload, progress: p } })));
                patch({ upload: info.valid ? { status: 'valid', file, progress: 1, info, error: null } : { status: 'invalid', file, progress: 1, info, error: info.error ?? 'File ini bukan FASTA yang valid.' } });
            } catch (e) { patch({ upload: { status: 'error', file, progress: 0, info: null, error: msg(e) } }); }
        },
        removeFile() { patch({ upload: noUpload }); },
        start() {
            const { upload } = ref.current;
            if (upload.status !== 'valid' || !upload.info?.uploadId || !upload.file) return;
            patch({ fileName: upload.file.name, analysisId: null, nuc: none(), phy: none(), lit: none(), save: { status: 'idle', error: null } });
            void run('nuc', upload.info.uploadId, null);
        },
        retry(k) { const c = ref.current; const id = c.upload.info?.uploadId; if (id) void run(k, id, k === 'lit' ? c.phy.data : null); },
        async save_() {
            const c = ref.current;
            if (c.save.status === 'saving' || !c.nuc.data || !c.phy.data || !c.lit.data) return;
            patch({ save: { status: 'saving', error: null } });
            try {
                const r = await (await getApi()).saveAnalysis({ filename: c.fileName, uploadId: c.upload.info?.uploadId, nucleotide: c.nuc.data, phylogeny: c.phy.data, literature: c.lit.data });
                patch({ analysisId: r.id, save: { status: 'saved', error: null } });
            } catch (e) { patch({ save: { status: 'error', error: msg(e) } }); }
        },
        async loadSaved(id) {
            const r = await (await getApi()).getAnalysis(id);
            const done = <T,>(data: T): Stage<T> => ({ status: 'done', data, error: null });
            patch({ fileName: r.filename, analysisId: r.id, save: { status: 'saved', error: null }, nuc: done(r.nucleotide), phy: done(r.phylogeny), lit: done(r.literature) });
        },
    };
    return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}