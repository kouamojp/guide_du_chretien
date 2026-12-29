'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { BibleChapter } from '@gdc/shared';
import { localPath } from '@/lib/paths';
import { FavoriteButton } from './favorite-button';
import { useT } from './lang-provider';

interface Props {
  data: BibleChapter;
  bookName: string;
  /** Verset demandé dans l'adresse. */
  target?: number;
  /** Versets déjà gardés, ou null pour un visiteur. */
  kept: number[] | null;
}

/** Le chapitre. Toucher un verset, ou son numéro au clavier, propose de le garder. */
export function Scripture({ data, bookName, target, kept }: Props) {
  const { lang, t } = useT();
  const [selected, setSelected] = useState<number>();
  const [favorites, setFavorites] = useState(() => new Set(kept));
  const marked = selected ?? target;
  const name = `${bookName} ${data.chapter}:${selected}`;

  function choose(verse: number) {
    // Un texte en cours de sélection, pour le copier, ne change pas le verset choisi.
    if (window.getSelection()?.isCollapsed === false) return;
    setSelected(verse === selected ? undefined : verse);
  }

  return (
    <>
      <p lang="fr">
        <span className="chapter" aria-hidden="true">{data.chapter}</span>
        {data.verses.map(({ verse, text }) => {
          const favorite = favorites.has(verse);
          const [first, ...rest] = text.split(' ');
          return (
            <span key={verse} id={`v${verse}`} className={verse === marked ? 'verse chosen' : 'verse'} onClick={() => choose(verse)}>
              {/* Le numéro ne reste jamais seul en fin de ligne. */}
              <span className="together"><sup>
                <button
                  type="button" className={favorite ? 'kept' : undefined} aria-pressed={verse === selected}
                  lang={lang} aria-label={t.bible.verse(verse, favorite)}
                >
                  {verse}
                </button>
              </sup>{first}</span>{' '}
              {rest.join(' ')}{' '}
            </span>
          );
        })}
      </p>
      {selected !== undefined && (
        <div className="verse-bar" role="region" aria-label={t.bible.chosen}>
          <strong role="status">{name}</strong>
          {kept
            ? (
              <FavoriteButton
                key={selected} place={{ book: data.book, chapter: data.chapter, verse: selected }} name={name}
                kept={favorites.has(selected)}
                onChange={(on) => setFavorites((old) => {
                  const next = new Set(old);
                  if (on) next.add(selected);
                  else next.delete(selected);
                  return next;
                })}
              />
            )
            : <Link href={localPath('/connexion', lang)}>{t.favorites.signIn}</Link>}
          <button type="button" className="link" onClick={() => setSelected(undefined)}>{t.close}</button>
        </div>
      )}
    </>
  );
}
