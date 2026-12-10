'use client';
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { getApi, setToken } from './api';
import type {
    AnalisisAtgcResult,
    DeskripsiResult,
    DetailAnalisis,
    LiteratureResult,
    PohonResult,
    Stage,
    StageKey,
    User,
} from './types';

interface UploadState {
    status: 'idle' | 'uploading' | 'valid' | 'invalid' | 'error';
    file: File | null;
    progress: number;
    error: string | null;
    sizeBytes: number | null;
}

interface State {
    ready: boolean;
    user: User | null;
    /** True saat detail analisis tersimpan sedang diambil dari database. */
    historyLoading: boolean;
    historyError: string | null;
    fileName: string;
    analysisId: string | null;
    upload: UploadState;
    atgc: Stage<AnalisisAtgcResult>;
    deskripsi: Stage<DeskripsiResult>;
    pohon: Stage<PohonResult>;
    literatur: Stage<LiteratureResult>;
    running: boolean;
}

const none = <T,>(): Stage<T> => ({ status: 'idle', data: null, error: null });
const noUpload: UploadState = {
    status: 'idle',
    file: null,
    progress: 0,
    error: null,
    sizeBytes: null,
};
const initial: State = {
    ready: false,
    user: null,
    historyLoading: false,
    historyError: null,
    fileName: '',
    analysisId: null,
    upload: noUpload,
    atgc: none(),
    deskripsi: none(),
    pohon: none(),
    literatur: none(),
    running: false,
};

const msg = (error: unknown) =>
    error instanceof Error ? error.message : 'Terjadi kesalahan';

interface Ctx extends State {
    allDone: boolean;
    hasError: boolean;
    login(email: string, password: string): Promise<void>;
    logout(): void;
    pickFile(file: File | undefined): Promise<void>;
    removeFile(): void;
    start(): Promise<void>;
    retry(key: StageKey): void;
    loadSaved(id: string): Promise<void>;
}

const AppCtx = createContext<Ctx | null>(null);
export const useApp = () => {
    const context = useContext(AppCtx);
    if (!context) throw new Error('useApp di luar AppProvider');
    return context;
};

export function AppProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<State>(initial);
    const ref = useRef(state);
    ref.current = state;
    /** Penanda eksekusi: mencegah respons pipeline lama menimpa analisis baru. */
    const runRef = useRef(0);

    const patch = (partial: Partial<State>) =>
        setState((prev) => ({ ...prev, ...partial }));

    useEffect(() => {
        let alive = true;

        (async () => {
            try {
                const raw = sessionStorage.getItem('gp-session');
                if (raw) {
                    const session = JSON.parse(raw) as { token?: string };
                    if (session.token) {
                        setToken(session.token);
                        const user = await (await getApi()).me();
                        if (alive) {
                            setState((prev) => ({ ...prev, user, ready: true }));
                        }
                        return;
                    }
                }
            } catch {
                setToken(null);
                sessionStorage.removeItem('gp-session');
            }

            if (alive) setState((prev) => ({ ...prev, ready: true }));
        })();

        return () => {
            alive = false;
        };
    }, []);

    /**
     * Menjalankan pipeline secara berurutan:
     * /analisis_atgc -> /deskripsi -> /pohon -> /literatur.
     *
     * Semua panggilan memakai await sehingga UI tetap responsif dan setiap
     * tahap dapat menampilkan animasi loading-nya sendiri.
     */
    const runPipeline = useCallback(async (from: StageKey, file: File | null) => {
        const api = await getApi();
        const runId = ++runRef.current;
        const alive = () => runRef.current === runId;
        const current = ref.current;

        let atgc = current.atgc.data;
        let deskripsi = current.deskripsi.data;
        let analysisId = current.analysisId;

        const setStage = <T,>(key: StageKey, stage: Stage<T>) => {
            if (!alive()) return;
            setState((prev) => ({ ...prev, [key]: stage }) as State);
        };
        const fail = (key: StageKey, error: unknown) => {
            setStage(key, { status: 'error', data: null, error: msg(error) });
        };
        const stop = () => {
            if (alive()) setState((prev) => ({ ...prev, running: false }));
        };

        if (from === 'atgc') {
            if (!file) {
                fail('atgc', new Error('File FASTA tidak tersedia. Unggah file baru untuk memulai.'));
                stop();
                return;
            }

            setState((prev) => ({
                ...prev,
                fileName: file.name,
                analysisId: null,
                upload: {
                    status: 'uploading',
                    file,
                    progress: 0,
                    error: null,
                    sizeBytes: file.size,
                },
                atgc: { status: 'loading', data: null, error: null },
                deskripsi: none(),
                pohon: none(),
                literatur: none(),
                running: true,
            }));

            try {
                atgc = await api.analisisAtgc(file, (progress) => {
                    if (!alive()) return;
                    setState((prev) => ({
                        ...prev,
                        upload: { ...prev.upload, progress },
                    }));
                });
            } catch (error) {
                if (alive()) {
                    setState((prev) => ({
                        ...prev,
                        upload: { ...prev.upload, status: 'error', error: msg(error) },
                        atgc: { status: 'error', data: null, error: msg(error) },
                        running: false,
                    }));
                }
                return;
            }

            if (!alive()) return;
            analysisId = atgc.analisis_id;
            setState((prev) => ({
                ...prev,
                analysisId,
                atgc: { status: 'done', data: atgc, error: null },
                upload: {
                    ...prev.upload,
                    status: 'valid',
                    progress: 1,
                    error: null,
                    sizeBytes: file.size,
                },
            }));
        } else {
            setState((prev) => ({ ...prev, running: true }));
        }

        if (from === 'atgc' || from === 'deskripsi') {
            if (!atgc) {
                fail('deskripsi', new Error('Hasil analisis ATGC belum tersedia.'));
                stop();
                return;
            }

            setStage('deskripsi', { status: 'loading', data: null, error: null });
            try {
                deskripsi = await api.deskripsi({
                    dna: atgc.dna,
                    analisis_id: analysisId ?? atgc.analisis_id,
                });
            } catch (error) {
                fail('deskripsi', error);
                stop();
                return;
            }

            if (!alive()) return;
            setStage('deskripsi', { status: 'done', data: deskripsi, error: null });
        }

        /**
         * Pohon dan literatur dijalankan bersamaan setelah deskripsi selesai.
         * Keduanya punya status loading sendiri sehingga tidak saling menunggu.
         */
        const jalankanPohon = async () => {
            if (!atgc || !deskripsi) {
                fail('pohon', new Error('Data deskripsi belum tersedia untuk membangun pohon.'));
                return;
            }

            setStage('pohon', { status: 'loading', data: null, error: null });
            try {
                const result = await api.pohon({
                    dna: atgc.dna,
                    analisis_id: analysisId ?? atgc.analisis_id,
                    blast_records: deskripsi.Blast_Record,
                });
                if (result.error) throw new Error(result.error);
                if (alive()) {
                    setStage('pohon', { status: 'done', data: result, error: null });
                }
            } catch (error) {
                // Pohon gagal tidak menghentikan pencarian literatur.
                if (alive()) fail('pohon', error);
            }
        };

        const jalankanLiteratur = async () => {
            if (!deskripsi) {
                fail('literatur', new Error('Data deskripsi belum tersedia untuk mencari literatur.'));
                return;
            }

            setStage('literatur', { status: 'loading', data: null, error: null });
            try {
                const result = await api.literatur({
                    blast_records: deskripsi.Blast_Record,
                    accession: deskripsi.Accession,
                    definition: deskripsi.Definition,
                    organism: deskripsi.Organism,
                    analisis_id: analysisId ?? atgc?.analisis_id,
                });
                if (alive()) {
                    setStage('literatur', { status: 'done', data: result, error: null });
                }
            } catch (error) {
                if (alive()) fail('literatur', error);
            }
        };

        const tugas: Promise<void>[] = [];

        // Retry yang ditargetkan: literatur hanya mengulang literatur,
        // pohon hanya mengulang pohon. Pipeline normal menjalankan keduanya
        // secara paralel setelah deskripsi selesai.
        if (from !== 'literatur') tugas.push(jalankanPohon());
        if (from !== 'pohon') tugas.push(jalankanLiteratur());

        await Promise.allSettled(tugas);
        stop();
    }, []);

    /**
     * Muat analisis tersimpan. Data yang sudah ada di database (ATGC,
     * deskripsi, pohon) langsung ditampilkan, lalu literatur diminta ulang
     * di latar belakang tanpa menahan navigasi.
     */
    const loadSaved = useCallback(async (id: string) => {
        const runId = ++runRef.current;
        const alive = () => runRef.current === runId;

        // Animasi loading di halaman hasil selagi detail diambil dari database.
        setState((prev) => ({
            ...prev,
            historyLoading: true,
            historyError: null,
            running: true,
        }));

        const api = await getApi();

        let detail: DetailAnalisis;
        try {
            detail = await api.detail(id);
        } catch (error) {
            if (!alive()) return;
            setState((prev) => ({
                ...prev,
                historyLoading: false,
                historyError: msg(error),
                running: false,
            }));
            return;
        }

        if (!alive()) return;

        const atgc: AnalisisAtgcResult | null = detail.sekuens
            ? {
                analisis_id: detail.id,
                jumlah_a: detail.sekuens.jumlah_a,
                jumlah_t: detail.sekuens.jumlah_t,
                jumlah_g: detail.sekuens.jumlah_g,
                jumlah_c: detail.sekuens.jumlah_c,
                panjang_dna: detail.sekuens.panjang,
                gc_konten: detail.sekuens.konten_gc,
                at_konten: detail.sekuens.konten_at,
                dna: detail.sekuens.sequence_dna,
            }
            : null;

        const deskripsi: DeskripsiResult | null = detail.deskripsi_sekuens
            ? {
                analisis_id: detail.id,
                LOCUS: detail.deskripsi_sekuens.locus,
                Definition: detail.deskripsi_sekuens.definition,
                Organism: detail.deskripsi_sekuens.organism,
                Authors: detail.deskripsi_sekuens.author,
                Accession: detail.deskripsi_sekuens.accession ?? '',
                // Blast_Record tidak disimpan di riwayat; literatur memakai accession.
                Blast_Record: { query_length: 0, alignments: [] },
            }
            : null;

        const pohon: PohonResult | null = detail.filogenetik
            ? {
                analisis_id: detail.id,
                newick: detail.filogenetik.newick,
                pohon: detail.filogenetik.pohon,
                model: detail.filogenetik.model,
                jumlah_sekuens: detail.filogenetik.jumlah_sekuens,
                parameter: {
                    min_identity: 0,
                    min_coverage: 0,
                    max_evalue: 0,
                    bootstrap: detail.filogenetik.bootstrap,
                },
                sekuens_dipakai: detail.filogenetik.sekuens.map((sequence) => ({
                    accession: sequence.accession,
                    spesies: sequence.spesie,
                    identity: sequence.identity,
                    coverage: sequence.coverage,
                    evalue: sequence.evalue,
                })),
            }
            : null;

        setState((prev) => ({
            ...prev,
            ready: true,
            historyLoading: false,
            historyError: null,
            fileName: detail.filename ?? '',
            analysisId: detail.id,
            upload: {
                status: 'valid',
                file: null,
                progress: 1,
                error: null,
                sizeBytes: null,
            },
            atgc: atgc ? { status: 'done', data: atgc, error: null } : none(),
            deskripsi: deskripsi ? { status: 'done', data: deskripsi, error: null } : none(),
            pohon: pohon ? { status: 'done', data: pohon, error: null } : none(),
            literatur: { status: 'loading', data: null, error: null },
            running: true,
        }));

        const accession =
            detail.deskripsi_sekuens?.accession ??
            detail.filogenetik?.sekuens?.[0]?.accession ??
            '';

        if (!accession) {
            if (alive()) {
                setState((prev) => ({
                    ...prev,
                    literatur: {
                        status: 'error',
                        data: null,
                        error: 'Accession tidak tersimpan pada analisis ini, literatur tidak dapat dimuat ulang.',
                    },
                    running: false,
                }));
            }
            return;
        }

        // Literatur berjalan di latar belakang: data lain sudah tampil dan
        // pengguna tidak perlu menunggu PubMed untuk melihat hasil tersimpan.
        void (async () => {
            try {
                const literatur = await api.literatur({
                    accession,
                    definition: detail.deskripsi_sekuens?.definition,
                    organism: detail.deskripsi_sekuens?.organism,
                    analisis_id: detail.id,
                });
                if (!alive()) return;
                setState((prev) => ({
                    ...prev,
                    literatur: { status: 'done', data: literatur, error: null },
                    running: false,
                }));
            } catch (error) {
                if (!alive()) return;
                setState((prev) => ({
                    ...prev,
                    literatur: { status: 'error', data: null, error: msg(error) },
                    running: false,
                }));
            }
        })();
    }, []);

    const value: Ctx = {
        ...state,
        allDone:
            state.atgc.status === 'done' &&
            state.deskripsi.status === 'done' &&
            state.pohon.status === 'done' &&
            state.literatur.status === 'done',
        hasError:
            state.atgc.status === 'error' ||
            state.deskripsi.status === 'error' ||
            state.pohon.status === 'error' ||
            state.literatur.status === 'error',

        async login(email, password) {
            const result = await (await getApi()).login(email, password);
            setToken(result.token);
            sessionStorage.setItem('gp-session', JSON.stringify({ token: result.token }));
            patch({ user: result.user });
        },

        logout() {
            runRef.current += 1;
            setToken(null);
            sessionStorage.removeItem('gp-session');
            setState({ ...initial, ready: true });
        },

        async pickFile(file) {
            if (!file) return;

            const name = file.name.toLowerCase();
            const allowed = ['.fasta', '.fa', '.fas', '.fna', '.txt'];
            if (!allowed.some((suffix) => name.endsWith(suffix))) {
                patch({
                    upload: {
                        status: 'invalid',
                        file,
                        progress: 0,
                        error: 'Ekstensi file harus .fasta, .fa, .fas, .fna, atau .txt.',
                        sizeBytes: file.size,
                    },
                });
                return;
            }

            patch({
                upload: {
                    status: 'uploading',
                    file,
                    progress: 0,
                    error: null,
                    sizeBytes: file.size,
                },
            });

            try {
                const text = await file.text();
                const trimmed = text.trimStart();
                if (!trimmed.startsWith('>')) {
                    throw new Error('Header FASTA (diawali ">") tidak ditemukan.');
                }

                const sequence = trimmed
                    .split('>')[1]
                    ?.split(/\r?\n/)
                    .slice(1)
                    .join('')
                    .replace(/\s/g, '') ?? '';
                if (!sequence) throw new Error('Sekuens DNA tidak ditemukan di dalam file.');

                runRef.current += 1;
                patch({
                    upload: {
                        status: 'valid',
                        file,
                        progress: 0,
                        error: null,
                        sizeBytes: file.size,
                    },
                    fileName: file.name,
                    analysisId: null,
                    historyLoading: false,
                    historyError: null,
                    atgc: none(),
                    deskripsi: none(),
                    pohon: none(),
                    literatur: none(),
                    running: false,
                });
            } catch (error) {
                patch({
                    upload: {
                        status: 'invalid',
                        file,
                        progress: 0,
                        error: msg(error),
                        sizeBytes: file.size,
                    },
                });
            }
        },

        removeFile() {
            runRef.current += 1;
            patch({
                upload: noUpload,
                fileName: '',
                analysisId: null,
                historyLoading: false,
                historyError: null,
                atgc: none(),
                deskripsi: none(),
                pohon: none(),
                literatur: none(),
                running: false,
            });
        },

        async start() {
            const file = ref.current.upload.file;
            if (!file) return;

            // Set status awal secara sinkron agar halaman /results langsung
            // menampilkan animasi loading, bukan keadaan "belum ada analisis".
            patch({
                fileName: file.name,
                analysisId: null,
                historyLoading: false,
                historyError: null,
                upload: {
                    status: 'uploading',
                    file,
                    progress: 0,
                    error: null,
                    sizeBytes: file.size,
                },
                atgc: { status: 'loading', data: null, error: null },
                deskripsi: none(),
                pohon: none(),
                literatur: none(),
                running: true,
            });

            await runPipeline('atgc', file);
        },

        retry(key) {
            const current = ref.current;
            if (current.running) return;
            if (key === 'atgc') {
                void runPipeline('atgc', current.upload.file);
            } else {
                void runPipeline(key, null);
            }
        },

        loadSaved,
    };

    return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
