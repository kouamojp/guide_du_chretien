import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Administration', robots: { index: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page wide">
      <header className="bar">
        <Link className="brand" href="/">Le Guide du Chrétien</Link>
        <nav className="nav" aria-label="Administration">
          <Link href="/admin">Contenus</Link>
          <Link href="/admin/calendrier">Calendrier</Link>
        </nav>
      </header>
      <main>{children}</main>
    </div>
  );
}
