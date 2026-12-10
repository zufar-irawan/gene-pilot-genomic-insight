import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/lib/store';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = { title: 'Gene Pilot', description: 'Platform analisis sekuens DNA (FASTA)' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={inter.variable}>
      <body>
        {process.env.NEXT_PUBLIC_DEMO === '1' && <div className="demo">MODE DEMO: data pada halaman ini bukan hasil analisis nyata</div>}
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}