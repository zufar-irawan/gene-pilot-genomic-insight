export interface User { name: string; title?: string; email?: string; memberSince?: string }
export interface LoginResponse { token: string; user: User }
export interface ValidateResponse { valid: boolean; uploadId?: string; filename: string; sizeBytes: number; lengthBp?: number; error?: string }
export interface NtStat { count: number; percent: number }
/** Service 1: nucleotide_analysis.py + content_percentage.py */
export interface NucleotideResult {
    header: string; sequence: string; isValidDna: boolean; length: number;
    counts: { A: NtStat; T: NtStat; G: NtStat; C: NtStat }; gc: NtStat; at: NtStat; elapsedSeconds?: number;
}
export interface BlastHit { accession: string; title?: string; organism?: string; identityPercent?: number; evalue?: number }
/** Service 2: sequence_description.py (Entrez) + BLAST + MAFFT + IQ-TREE (phylogenetic_tree.py) */
export interface PhylogenyResult {
    accession: string; version?: string; description: string; organism?: string; lineage?: string;
    hits: BlastHit[]; alignment?: string; newick?: string; queryLabel?: string;
}
export interface Article { pmid: string; title: string; authors?: string[]; year?: number | string; journal?: string; abstract?: string }
/** Service 3: literature_retrieval.py (PubMed via Entrez) */
export interface LiteratureResult { articles: Article[] }
export interface AnalysisItem { id: string; filename: string; organism?: string; accession?: string; lengthBp?: number; createdAt: string }
export interface AnalysisList { items: AnalysisItem[]; total: number; pageSize: number }
export interface SavePayload { filename: string; uploadId?: string; nucleotide: NucleotideResult; phylogeny: PhylogenyResult; literature: LiteratureResult }
export interface SavedAnalysis extends SavePayload { id: string }

export type StageKey = 'nuc' | 'phy' | 'lit';
export type Status = 'idle' | 'loading' | 'done' | 'error';
export interface Stage<T> { status: Status; data: T | null; error: string | null }

export interface Api {
    login(username: string, password: string): Promise<LoginResponse>;
    validateFasta(file: File, onProgress: (p: number) => void): Promise<ValidateResponse>;
    nucleotide(uploadId: string): Promise<NucleotideResult>;
    phylogeny(uploadId: string): Promise<PhylogenyResult>;
    literature(description: string): Promise<LiteratureResult>;
    saveAnalysis(p: SavePayload): Promise<{ id: string }>;
    listAnalyses(p: { page: number; q: string }): Promise<AnalysisList>;
    getAnalysis(id: string): Promise<SavedAnalysis>;
    downloadReport(id: string): Promise<Blob>;
}