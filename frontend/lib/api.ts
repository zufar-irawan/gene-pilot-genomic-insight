/**
 * Lapisan API Gene Pilot (Axios).
 *
 * Kontrak backend (FastAPI):
 *  POST /auth/login              {email,password}            -> {access_token, token_type}
 *  GET  /auth/me                                             -> User
 *  POST /analyse/analisis_atgc   multipart(fasta_file)       -> AnalisisAtgcResult
 *  POST /analyse/deskripsi       {dna, analisis_id}          -> DeskripsiResult
 *  POST /analyse/pohon           {dna, analisis_id, blast_records} -> PohonResult
 *  POST /analyse/literatur       {blast_records, ...}        -> Article[]
 *  GET  /analyse/riwayat                                     -> RiwayatItem[]
 *  GET  /analyse/riwayat/{id}                                -> DetailAnalisis
 */
import axios, { type AxiosProgressEvent } from 'axios';
import type {
    AnalisisAtgcResult,
    Api,
    Article,
    DeskripsiPayload,
    DeskripsiResult,
    DetailAnalisis,
    LiteraturPayload,
    LiteratureResult,
    LoginResponse,
    PohonPayload,
    PohonResult,
    RiwayatItem,
    TokenResponse,
    User,
} from './types';

const BASE = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000').replace(/\/$/, '');

export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
    }
}

let token: string | null = null;
export const setToken = (value: string | null) => {
    token = value;
};

/** Instance Axios tunggal untuk seluruh aplikasi. */
const client = axios.create({ baseURL: BASE });

// Token disisipkan otomatis ke setiap request.
client.interceptors.request.use((config) => {
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

/** Ubah error Axios/FastAPI menjadi ApiError dengan pesan yang ramah. */
function toApiError(error: unknown): ApiError {
    if (error instanceof ApiError) return error;

    if (axios.isAxiosError(error)) {
        const status = error.response?.status ?? 0;
        const data = error.response?.data as
            | { detail?: unknown; message?: unknown }
            | undefined;
        let detail = data?.detail ?? data?.message;

        if (Array.isArray(detail)) {
            detail = detail
                .map((item) => {
                    if (typeof item === 'string') return item;
                    if (item && typeof item === 'object' && 'msg' in item) {
                        return String((item as { msg?: unknown }).msg);
                    }
                    return String(item);
                })
                .join('; ');
        }

        if (!error.response) {
            return new ApiError('Backend tidak dapat dihubungi', 0);
        }

        const message =
            typeof detail === 'string' && detail
                ? detail
                : error.message || `Error ${status}`;

        return new ApiError(message, status);
    }

    return new ApiError(
        error instanceof Error ? error.message : 'Terjadi kesalahan',
        0,
    );
}

async function get<T>(path: string): Promise<T> {
    try {
        const response = await client.get<T>(path);
        return response.data;
    } catch (error) {
        throw toApiError(error);
    }
}

async function post<T>(path: string, body: unknown): Promise<T> {
    try {
        const response = await client.post<T>(path, body);
        return response.data;
    } catch (error) {
        throw toApiError(error);
    }
}

export const realApi: Api = {
    async login(email, password): Promise<LoginResponse> {
        const result = await post<TokenResponse>('/auth/login', { email, password });
        setToken(result.access_token);

        const user = await get<User>('/auth/me');
        return { token: result.access_token, user };
    },

    me: () => get<User>('/auth/me'),

    async analisisAtgc(file, onProgress): Promise<AnalisisAtgcResult> {
        const form = new FormData();
        form.append('fasta_file', file);

        try {
            const response = await client.post<AnalisisAtgcResult>(
                '/analyse/analisis_atgc',
                form,
                {
                    onUploadProgress: (event: AxiosProgressEvent) => {
                        if (event.total) {
                            onProgress(Math.min(event.loaded / event.total, 1));
                        }
                    },
                },
            );

            onProgress(1);
            return response.data;
        } catch (error) {
            throw toApiError(error);
        }
    },

    deskripsi: (payload: DeskripsiPayload) =>
        post<DeskripsiResult>('/analyse/deskripsi', payload),

    pohon: (payload: PohonPayload) =>
        post<PohonResult>('/analyse/pohon', payload),

    async literatur(payload: LiteraturPayload): Promise<LiteratureResult> {
        const result = await post<Article[] | LiteratureResult>(
            '/analyse/literatur',
            payload,
        );
        return Array.isArray(result) ? { articles: result } : result;
    },

    riwayat: () => get<RiwayatItem[]>('/analyse/riwayat'),

    detail: (id: string) =>
        get<DetailAnalisis>(`/analyse/riwayat/${encodeURIComponent(id)}`),
};

/** Dipertahankan sebagai fungsi async agar pemanggil lama tidak perlu berubah. */
export async function getApi(): Promise<Api> {
    return realApi;
}
