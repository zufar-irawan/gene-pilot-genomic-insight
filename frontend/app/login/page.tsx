'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/store';

export default function LoginPage() {
    const { login, user, ready } = useApp();
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (ready && user) router.replace('/analyze');
    }, [ready, user, router]);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setBusy(true);
        setError('');
        try {
            await login(String(form.get('email')), String(form.get('password')));
            router.push('/analyze');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Login gagal');
            setBusy(false);
        }
    }

    return (
        <div className="login"><div className="card">
            <div className="center">
                <div className="brand" style={{ justifyContent: 'center' }}>Gene Pilot</div>
                <h2 style={{ color: 'var(--ink)', marginTop: 12 }}>Welcome to Gene Pilot</h2>
                <p className="sub">
                    Masuk untuk menjalankan pipeline analisis DNA dan menyimpan riwayat.
                </p>
            </div>

            <form onSubmit={submit}>
                <label htmlFor="email">Email</label>
                <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    placeholder="name@university.edu"
                    required
                />
                <label htmlFor="password">Password</label>
                <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                />
                {error && <div className="err" role="alert" style={{ marginTop: 12 }}>{error}</div>}
                <button className="p" style={{ width: '100%', marginTop: 18 }} disabled={busy}>
                    {busy ? (
                        <>
                            <span className="spinner xs" aria-hidden="true" /> Memproses…
                        </>
                    ) : (
                        'Sign In to Workspace →'
                    )}
                </button>
            </form>

            <p className="mono" style={{ marginTop: 22, marginBottom: 0, textAlign: 'center' }}>
                Pendaftaran akun dinonaktifkan. Hubungi administrator untuk akses.
            </p>
        </div></div>
    );
}
