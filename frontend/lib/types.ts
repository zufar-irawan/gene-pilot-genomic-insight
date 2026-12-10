/** Tipe data frontend yang mencerminkan kontrak FastAPI Gene Pilot. */

export interface User {
    id: string;
    email: string;
    created_at: string;
}

export interface TokenResponse {
    access_token: string;
    token_type: string;
}

export interface LoginResponse {
    token: string;
    user: User;
}

/** Service 1: POST /analyse/analisis_atgc (multipart file FASTA). */
export interface AnalisisAtgcResult {
    analisis_id: string;
    jumlah_a: number;
    jumlah_t: number;
    jumlah_g: number;
    jumlah_c: number;
    panjang_dna: number;
    gc_konten: number;
    at_konten: number;
    dna: string;
}

export interface BlastHsp {
    identities: number;
    align_length: number;
    query_start: number;
    query_end: number;
    expect: number;
    sbjct: string;
}

export interface BlastAlignment {
    hit_id: string;
    hit_def: string;
    accession: string | null;
    hsps: BlastHsp[];
}

export interface BlastRecord {
    query_length: number;
    alignments: BlastAlignment[];
}

/** Service 2a: POST /analyse/deskripsi. */
export interface DeskripsiResult {
    analisis_id: string;
    LOCUS: string;
    Definition: string;
    Accession: string;
    Organism: string;
    Authors: string;
    Blast_Record: BlastRecord;
}

export interface PohonSequence {
    accession: string;
    spesies: string;
    identity: number;
    coverage: number;
    evalue: number;
}

/** Service 2b: POST /analyse/pohon. */
export interface PohonResult {
    analisis_id?: string;
    newick?: string;
    pohon?: unknown;
    model?: string;
    jumlah_sekuens?: number;
    sekuens_dipakai?: PohonSequence[];
    parameter?: {
        min_identity: number;
        min_coverage: number;
        max_evalue: number;
        bootstrap: number;
    };
    error?: string;
}

/** Service 3: POST /analyse/literatur. */
export interface Article {
    pmid: string;
    title: string;
    journal?: string;
    year?: number | string;
}

export interface LiteratureResult {
    articles: Article[];
}

export interface RingkasanSekuens {
    jumlah_a: number;
    jumlah_t: number;
    jumlah_g: number;
    jumlah_c: number;
    konten_at: number;
    konten_gc: number;
    panjang: number;
}

export interface RiwayatItem {
    id: string;
    filename: string | null;
    created_at: string;
    definition: string | null;
    organism: string | null;
    accession: string | null;
    sekuens: RingkasanSekuens | null;
}

export interface DetailDeskripsi {
    locus: string;
    definition: string;
    organism: string;
    author: string;
    accession: string | null;
}

export interface DetailFilogenetikSekuens {
    accession: string;
    spesie: string;
    identity: number;
    coverage: number;
    evalue: number;
}

export interface DetailFilogenetik {
    newick: string;
    pohon: unknown;
    model: string;
    jumlah_sekuens: number;
    bootstrap: number;
    sekuens: DetailFilogenetikSekuens[];
}

export interface DetailSekuens extends RingkasanSekuens {
    sequence_dna: string;
}

export interface DetailAnalisis {
    id: string;
    filename: string | null;
    object_key: string | null;
    created_at: string;
    sekuens: DetailSekuens | null;
    deskripsi_sekuens: DetailDeskripsi | null;
    filogenetik: DetailFilogenetik | null;
    download_url: string | null;
}

export type StageKey = 'atgc' | 'deskripsi' | 'pohon' | 'literatur';
export type Status = 'idle' | 'loading' | 'done' | 'error';

export interface Stage<T> {
    status: Status;
    data: T | null;
    error: string | null;
}

export interface DeskripsiPayload {
    dna: string;
    analisis_id: string;
}

export interface PohonPayload {
    dna: string;
    analisis_id: string;
    blast_records: BlastRecord;
}

export interface LiteraturPayload {
    blast_records?: BlastRecord;
    accession?: string;
    definition?: string;
    organism?: string;
    analisis_id?: string;
    retmax?: number;
}

export interface Api {
    login(email: string, password: string): Promise<LoginResponse>;
    me(): Promise<User>;
    analisisAtgc(file: File, onProgress: (progress: number) => void): Promise<AnalisisAtgcResult>;
    deskripsi(payload: DeskripsiPayload): Promise<DeskripsiResult>;
    pohon(payload: PohonPayload): Promise<PohonResult>;
    literatur(payload: LiteraturPayload): Promise<LiteratureResult>;
    riwayat(): Promise<RiwayatItem[]>;
    detail(id: string): Promise<DetailAnalisis>;
}
