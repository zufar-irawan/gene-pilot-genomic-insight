'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Nav from '@/components/Nav';
import { useApp } from '@/lib/store';

export default function MainLayout({ children }: { children: React.ReactNode }) {
    const { ready, user } = useApp();
    const router = useRouter();
    useEffect(() => { if (ready && !user) router.replace('/login'); }, [ready, user, router]);
    if (!ready || !user) return null;
    return (
        <>
            <Nav />
            <main>{children}</main>
            <footer><span>Gene Pilot Bioinformatics Platform • High-throughput sequence alignment &amp; annotation</span><span>© 2025 Gene Pilot Systems. All rights reserved.</span></footer>
        </>
    );
}