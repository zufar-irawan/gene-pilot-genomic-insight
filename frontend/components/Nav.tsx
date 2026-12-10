'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useApp } from '@/lib/store';

export default function Nav() {
    const path = usePathname();
    const { atgc, running } = useApp();
    const items = [
        { href: '/analyze', label: 'Analyze', off: false },
        { href: '/analyses', label: 'My Analyses', off: false },
        { href: '/results', label: 'Results', off: atgc.status === 'idle' && !running },
        { href: '/account', label: 'Account', off: false },
    ];

    return (
        <header>
            <Link href="/analyze" className="brand">Gene Pilot</Link>
            <nav aria-label="Navigasi utama">
                {items.map((item) => (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`${path === item.href ? 'on' : ''} ${item.off ? 'off' : ''}`}
                        aria-disabled={item.off}
                        tabIndex={item.off ? -1 : undefined}
                    >
                        {item.label}
                    </Link>
                ))}
            </nav>
        </header>
    );
}
