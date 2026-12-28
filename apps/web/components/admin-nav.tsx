'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function AdminNav() {
  const calendar = usePathname().startsWith('/admin/calendrier');
  return (
    <nav className="nav" aria-label="Administration">
      <Link href="/admin" aria-current={calendar ? undefined : 'page'}>Contenus</Link>
      <Link href="/admin/calendrier" aria-current={calendar ? 'page' : undefined}>Calendrier</Link>
    </nav>
  );
}
