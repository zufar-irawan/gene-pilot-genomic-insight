'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/lib/store';

export default function LoginPage() {
    const { login, enterGuest } = useApp();
    const router = useRouter();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function submit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true); setError('');
        try { await login(String(f.get('u')), String(f.get('p'))); router.push('/analyze'); }
        catch (err) { setError(err instanceof Error ? err.message : 'Login gagal'); setBusy(false); }
    }
    return (
        <div className="login"><div className="card">
            <div className="center">
                <div className="brand" style={{ justifyContent: 'center' }}>Gene Pilot</div>
                <h2 style={{ color: 'var(--ink)', marginTop: 12 }}>Welcome to Gene Pilot</h2>
                <p className="sub">Streamlined bioinformatics &amp; DNA sequence intelligence for researchers and students.</p>
            </div>
            <form onSubmit={submit}>
                <label htmlFor="u">Email / Username</label>
                <input id="u" name="u" autoComplete="username" placeholder="name@university.edu or institute.org" required />
                <label htmlFor="p">Password</label>
                <input id="p" name="p" type="password" autoComplete="current-password" required />
                {error && <div className="err" role="alert" style={{ marginTop: 12 }}>{error}</div>}
                <button className="p" style={{ width: '100%', marginTop: 18 }} disabled={busy}>{busy ? 'Memproses…' : 'Sign In to Workspace →'}</button>
            </form>
            <div style={{ marginTop: 24, background: 'var(--panel)', borderRadius: 10, padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span><b>Exploring pipelines?</b><br /><span className="mono">Zero-credential instant run mode</span></span>
                <button onClick={() => { enterGuest(); router.push('/analyze'); }}>Continue as Guest Researcher</button>
            </div>
        </div></div>
    );
}