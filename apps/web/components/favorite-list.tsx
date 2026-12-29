'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Favorite } from '@gdc/shared';
import { FavoriteButton } from './favorite-button';

/** Un verset retiré reste affiché jusqu'au prochain passage : on peut encore se raviser. */
export function FavoriteList({ items }: { items: (Favorite & { name: string; href: string })[] }) {
  const [list] = useState(items);
  return (
    <ul className="rows results">
      {list.map((f) => (
        <li key={f.name}>
          <Link href={f.href} prefetch={false}>{f.name}</Link>
          <p lang={f.lang}>{f.text}</p>
          <FavoriteButton place={f} name={f.name} kept />
        </li>
      ))}
    </ul>
  );
}
