'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/lib/store';

export default function Nav() {
    const path = usePathname();
    const { guest, nuc } = useApp();
    const items = [
        { href: '/analyze', label: 'Analyze', off: false },
        { href: '/analyses', label: 'My Analyses', off: guest },
        { href: '/results', label: 'Results', off: nuc.status === 'idle' },
        { href: '/account', label: 'Account', off: guest },
    ];
    return (
        <header>
            <Link href="/analyze" className="brand">Gene Pilot</Link>
            <nav aria-label="Navigasi utama">
                {items.map(i => (
                    <Link key={i.href} href={i.href} className={`${path === i.href ? 'on' : ''} ${i.off ? 'off' : ''}`} aria-disabled={i.off} tabIndex={i.off ? -1 : undefined}>{i.label}</Link>
                ))}
            </nav>
        </header>
    );
}