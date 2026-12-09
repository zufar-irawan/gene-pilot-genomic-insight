/**
 * Lapisan API Gene Pilot. KONTRAK USULAN FRONTEND: backend belum memiliki endpoint ini
 * (routes/analyse.py saat ini baru POST /analyse/ yang mengembalikan 0). Sesuaikan salah satu sisi.
 *
 *  POST /auth/login                 {username,password}       -> LoginResponse
 *  POST /analyse/validate           multipart(file)           -> ValidateResponse
 *  POST /analyse/nucleotide         {uploadId}                -> NucleotideResult
 *  POST /analyse/phylogeny          {uploadId}                -> PhylogenyResult
 *  POST /analyse/literature         {description}             -> LiteratureResult
 *  POST /analyses                   SavePayload               -> {id}
 *  GET  /analyses?page=&q=                                    -> AnalysisList
 *  GET  /analyses/{id}                                        -> SavedAnalysis
 *  GET  /analyses/{id}/report                                 -> PDF
 * JSON memakai camelCase (di Pydantic: alias_generator=to_camel). Error: {"message": "..."}.
 */
import type { Api, ValidateResponse } from './types';

export const DEMO = process.env.NEXT_PUBLIC_DEMO === '1';
const BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

export class ApiError extends Error {
    status: number;
    constructor(message: string, status: number) { super(message); this.status = status; }
}
let token: string | null = null;
export const setToken = (t: string | null) => { token = t; };

async function req<T>(path: string, opts: { method?: string; json?: unknown; raw?: boolean } = {}): Promise<T> {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (opts.json !== undefined) headers['Content-Type'] = 'application/json';
    let r: Response;
    try {
        r = await fetch(BASE + path, { method: opts.method ?? 'GET', headers, body: opts.json !== undefined ? JSON.stringify(opts.json) : undefined });
    } catch { throw new ApiError('Backend tidak dapat dihubungi', 0); }
    if (!r.ok) {
        let m = r.statusText;
        try { const j = await r.json(); m = j.message ?? j.detail ?? m; } catch { /* body bukan JSON */ }
        throw new ApiError(typeof m === 'string' && m ? m : `Error ${r.status}`, r.status);
    }
    return (opts.raw ? await r.blob() : await r.json()) as T;
}
const post = <T,>(path: string, json: unknown) => req<T>(path, { method: 'POST', json });

export const realApi: Api = {
    login: (username, password) => post('/auth/login', { username, password }),
    validateFasta: (file, onProgress) => new Promise<ValidateResponse>((resolve, reject) => {
        const x = new XMLHttpRequest();
        x.open('POST', `${BASE}/analyse/validate`);
        if (token) x.setRequestHeader('Authorization', `Bearer ${token}`);
        x.upload.onprogress = e => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
        x.onload = () => {
            try {
                const j = JSON.parse(x.responseText);
                if (x.status < 300) resolve(j); else reject(new ApiError(j.message ?? j.detail ?? `Error ${x.status}`, x.status));
            } catch { reject(new ApiError('Respons backend tidak valid', x.status)); }
        };
        x.onerror = () => reject(new ApiError('Backend tidak dapat dihubungi', 0));
        const f = new FormData(); f.append('file', file); x.send(f);
    }),
    nucleotide: uploadId => post('/analyse/nucleotide', { uploadId }),
    phylogeny: uploadId => post('/analyse/phylogeny', { uploadId }),
    literature: description => post('/analyse/literature', { description }),
    saveAnalysis: p => post('/analyses', p),
    listAnalyses: ({ page, q }) => req(`/analyses?page=${page}&q=${encodeURIComponent(q)}`),
    getAnalysis: id => req(`/analyses/${encodeURIComponent(id)}`),
    downloadReport: id => req(`/analyses/${encodeURIComponent(id)}/report`, { raw: true }),
};

/** Mock hanya dimuat (dynamic import) saat NEXT_PUBLIC_DEMO=1, jadi tidak ikut jalur produksi. */
export async function getApi(): Promise<Api> {
    return DEMO ? (await import('./mock')).mockApi : realApi;
}