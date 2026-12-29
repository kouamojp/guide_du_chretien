import type { Metadata } from 'next';
import Link from 'next/link';
import { AdminNav } from '@/components/admin-nav';

export const metadata: Metadata = { title: 'Administration', robots: { index: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="page wide">
      <header className="bar">
        <Link className="brand" href="/">Le Guide du Chrétien</Link>
        <AdminNav />
      </header>
      <main>{children}</main>
    </div>
  );
}
