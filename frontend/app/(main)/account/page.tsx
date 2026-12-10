'use client';
import { useRouter } from 'next/navigation';
import AnalysesList from '@/components/AnalysesList';
import { useApp } from '@/lib/store';

export default function AccountPage() {
    const { user, logout } = useApp();
    const router = useRouter();
    if (!user) return null;

    const initials = user.email.split('@')[0].slice(0, 2).toUpperCase();

    return (
        <>
            <div className="card" style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="avatar" aria-hidden="true">{initials}</div>
                <div style={{ flex: 1 }}>
                    <h1 style={{ margin: 0, fontSize: 24 }}>{user.email}</h1>
                    <div className="sub" style={{ margin: '2px 0' }}>
                        Akun peneliti terdaftar
                    </div>
                    <div className="mono">
                        Member since {new Date(user.created_at).toLocaleDateString('id-ID')}
                    </div>
                </div>
                <button onClick={() => { logout(); router.push('/login'); }}>Sign out</button>
            </div>

            <div className="card">
                <h2 style={{ marginBottom: 6 }}>Keamanan Akun</h2>
                <p className="sub" style={{ marginBottom: 0 }}>
                    Pendaftaran, perubahan, dan penghapusan akun dinonaktifkan.
                    Akun hanya dapat dibuat oleh administrator.
                </p>
            </div>

            <h2 style={{ color: 'var(--ink)', fontSize: 24, margin: '28px 0 4px' }}>My Analyses</h2>
            <p className="sub">Filter dan buka kembali hasil pipeline sebelumnya.</p>
            <AnalysesList />
        </>
    );
}
