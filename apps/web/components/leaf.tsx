import Link from 'next/link';
import { Fragment } from 'react';
import { frenchSpacing, type DailyContent, type Lang } from '@gdc/shared';
import { getT } from '@/lib/i18n';
import { placeHref } from '@/lib/paths';
import { FavoriteButton } from './favorite-button';

/** Une journée, composée comme une page de Bible : grand numéro de chapitre, titres en rouge. */
export async function Leaf({ content, label, favorite, commentaryLang = 'fr' }: {
  content: Omit<DailyContent, 'date'>;
  label: string;
  /** Absent pour un visiteur, qui n'a pas de favoris. */
  favorite?: boolean;
  /** Langue du commentaire, qui peut différer de celle de la page. */
  commentaryLang?: Lang;
}) {
  const { lang, t } = await getT();
  const { verse } = content;
  const spaced = (text: string) => (commentaryLang === 'fr' ? frenchSpacing(text) : text);
  const parts = [
    [t.leaf.understand, content.explanation],
    [t.leaf.pray, content.prayer],
    [t.leaf.meditate, content.meditation],
    [t.leaf.act, content.action],
  ] as const;
  const notice = commentaryLang === lang ? t.frenchOnly.bible : t.frenchOnly.commentary;
  return (
    <article className="leaf" aria-label={label}>
      <blockquote>
        <p lang="fr">
          <span className="chapter" aria-hidden="true">{verse.place.chapter}</span>
          <sup aria-hidden="true">{verse.place.verse}</sup>
          {verse.text}
        </p>
        <footer>
          {verse.reference}, {verse.version}
          <div className="leaf-actions">
            <Link href={placeHref(verse.place, lang)}>{t.leaf.read}</Link>
            {favorite !== undefined && (
              <FavoriteButton key={verse.reference} name={verse.reference} kept={favorite} place={verse.place} />
            )}
          </div>
        </footer>
      </blockquote>
      {parts.map(([title, text]) => (
        <Fragment key={title}><h2>{title}</h2><p lang={commentaryLang}>{spaced(text)}</p></Fragment>
      ))}
      {!content.reviewed && <p className="leaf-note">{t.leaf.draft}</p>}
      {notice && <p className="leaf-note">{notice}</p>}
    </article>
  );
}
