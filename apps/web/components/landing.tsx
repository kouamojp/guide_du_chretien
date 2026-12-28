import Link from 'next/link';
import { themes, type SampleResponse } from '@gdc/shared';

/** Sans contenu publié, la page montre le verset seul et explique ce qui l'accompagne. */
const fallback: NonNullable<SampleResponse['content']> = {
  theme: 'Foi',
  verse: {
    reference: 'Psaumes 119:105',
    text: 'Ta parole est une lampe à mes pieds, Et une lumière sur mon sentier.',
    version: 'Louis Segond 1910',
  },
  explanation: 'Quelques phrases simples pour situer le passage et en saisir le sens.',
  prayer: 'Une courte prière inspirée du verset, à dire telle quelle ou avec vos mots.',
  meditation: 'Une question à garder avec vous.',
  action: 'Un geste concret, faisable dans la journée.',
  reviewed: true,
};

async function getSample(): Promise<SampleResponse> {
  try {
    const res = await fetch(`${process.env.API_URL ?? 'http://localhost:4000'}/sample`, { cache: 'no-store' });
    if (res.ok) return (await res.json()) as SampleResponse;
  } catch {
    // La page d'accueil reste lisible même si l'API ne répond pas.
  }
  return { content: null, themes: [] };
}

function Actions() {
  return (
    <div className="actions">
      <Link className="button" href="/inscription">Créer mon compte</Link>
      <Link className="button quiet" href="/connexion">Se connecter</Link>
    </div>
  );
}

export async function Landing() {
  const sample = await getSample();
  const content = sample.content ?? fallback;
  const [, chapter, verse] = /(\d+):(\d+)$/.exec(content.verse.reference) ?? [];

  return (
    <div className="page landing">
      <header className="bar"><span className="brand">Le Guide du Chrétien</span></header>
      <main>
        <div className="opening">
          <div className="invite">
            <h1><span>La Parole de Dieu.</span> <span>Dans ta poche.</span> <span>Chaque jour.</span></h1>
            <p className="intro">
              Chaque matin, un verset de la Bible, de quoi le comprendre, une prière, une question à méditer et un geste à poser.
            </p>
            <Actions />
          </div>

          <article className="leaf" aria-label="Exemple d'une journée">
            <blockquote>
              <p>
                <span className="chapter" aria-hidden="true">{chapter}</span>
                <sup aria-hidden="true">{verse}</sup>
                {content.verse.text}
              </p>
              <footer>{content.verse.reference}, {content.verse.version}</footer>
            </blockquote>
            <h2>Comprendre</h2><p>{content.explanation}</p>
            <h2>Prier</h2><p>{content.prayer}</p>
            <h2>Méditer</h2><p>{content.meditation}</p>
            <h2>Agir aujourd&apos;hui</h2><p>{content.action}</p>
            {!content.reviewed && <p className="leaf-note">Commentaire provisoire, en attente de relecture.</p>}
          </article>
        </div>

        <section className="themes">
          <h2>Douze thèmes, un pas à la fois</h2>
          <ul>
            {themes.map((theme) => {
              const open = sample.themes.includes(theme);
              return <li key={theme} className={open ? 'open' : undefined}>{theme}{open && <span> disponible</span>}</li>;
            })}
          </ul>
          <p className="intro">Les autres thèmes ouvriront à mesure que leurs textes seront écrits, puis relus.</p>
        </section>

        <section className="promises">
          <div>
            <h2>Un texte biblique fidèle</h2>
            <p>Les versets viennent de la Bible Louis Segond 1910. Les commentaires sont relus avant d&apos;être publiés.</p>
          </div>
          <div>
            <h2>Bientôt</h2>
            <p>Un rappel chaque matin, vos versets favoris et la Bible entière à lire dans l&apos;application.</p>
          </div>
        </section>

        <section className="closing">
          <h2>Commencez par le verset d&apos;aujourd&apos;hui</h2>
          <Actions />
        </section>
      </main>
    </div>
  );
}
