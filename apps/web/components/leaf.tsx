import Link from 'next/link';
import { frenchSpacing, parseReference, type DailyContent } from '@gdc/shared';
import { placeHref } from '@/lib/bible';
import { FavoriteButton } from './favorite-button';

/** Une journée, composée comme une page de Bible : grand numéro de chapitre, titres en rouge. */
export function Leaf({ content, label, favorite }: {
  content: Omit<DailyContent, 'date'>;
  label: string;
  /** Absent pour un visiteur, qui n'a pas de favoris. */
  favorite?: boolean;
}) {
  const { verse } = content;
  const place = parseReference(verse.reference);
  return (
    <article className="leaf" aria-label={label}>
      <blockquote>
        <p>
          <span className="chapter" aria-hidden="true">{place?.chapter}</span>
          <sup aria-hidden="true">{place?.verse}</sup>
          {verse.text}
        </p>
        <footer>
          {verse.reference}, {verse.version}
          {place && (
            <div className="leaf-actions">
              <Link href={placeHref(place)}>Lire le chapitre</Link>
              {place.verse && favorite !== undefined && (
                <FavoriteButton
                  key={verse.reference} name={verse.reference} kept={favorite}
                  place={{ book: place.book, chapter: place.chapter, verse: place.verse }}
                />
              )}
            </div>
          )}
        </footer>
      </blockquote>
      <h2>Comprendre</h2><p>{frenchSpacing(content.explanation)}</p>
      <h2>Prier</h2><p>{frenchSpacing(content.prayer)}</p>
      <h2>Méditer</h2><p>{frenchSpacing(content.meditation)}</p>
      <h2>Agir aujourd’hui</h2><p>{frenchSpacing(content.action)}</p>
      {!content.reviewed && <p className="leaf-note">Commentaire provisoire, en attente de relecture.</p>}
    </article>
  );
}
