'use client';
import { useRouter } from 'next/navigation';
import AnalysesList from '@/components/AnalysesList';
import { useApp } from '@/lib/store';

export default function AccountPage() {
    const { user, logout } = useApp();
    const router = useRouter();
    if (!user) return null;
    const initials = user.name.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
    return (
        <>
            <div className="card" style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
                <div className="avatar" aria-hidden="true">{initials}</div>
                <div style={{ flex: 1 }}>
                    <h1 style={{ margin: 0, fontSize: 24 }}>{user.name}</h1>
                    <div className="sub" style={{ margin: '2px 0' }}>{user.title}</div>
                    <div className="mono">{[user.email, user.memberSince && `Member since ${user.memberSince}`].filter(Boolean).join(' • ')}</div>
                </div>
                <button onClick={() => { logout(); router.push('/login'); }}>Sign out</button>
            </div>
            <h2 style={{ color: 'var(--ink)', fontSize: 24, margin: '28px 0 4px' }}>My Analyses</h2>
            <p className="sub">Filter, inspect, export, or reload previous sequence pipeline results.</p>
            <AnalysesList />
        </>
    );
}