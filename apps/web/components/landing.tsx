import Link from "next/link";
import { themes, type SampleResponse } from "@gdc/shared";
import { Leaf } from "@/components/leaf";
import { SiteHeader } from "@/components/site-header";

/** Sans contenu publié, la page montre le verset seul et explique ce qui l'accompagne. */
const fallback: NonNullable<SampleResponse["content"]> = {
  theme: "Foi",
  verse: {
    reference: "Psaumes 119:105",
    text: "Ta parole est une lampe à mes pieds, Et une lumière sur mon sentier.",
    version: "Louis Segond 1910",
  },
  explanation:
    "Quelques phrases simples pour situer le passage et en saisir le sens.",
  prayer:
    "Une courte prière inspirée du verset, à dire telle quelle ou avec vos mots.",
  meditation: "Une question à garder avec vous.",
  action: "Un geste concret, faisable dans la journée.",
  reviewed: true,
};

async function getSample(): Promise<SampleResponse> {
  try {
    const res = await fetch(
      `${process.env.API_URL ?? "http://localhost:4000"}/sample`,
      { cache: "no-store" },
    );
    if (res.ok) return (await res.json()) as SampleResponse;
  } catch {
    // La page d'accueil reste lisible même si l'API ne répond pas.
  }
  return { content: null, themes: [] };
}

function Actions() {
  return (
    <div className="actions">
      <Link className="button" href="/inscription">
        Créer mon compte
      </Link>
      <Link className="button quiet" href="/connexion">
        Se connecter
      </Link>
    </div>
  );
}

export async function Landing() {
  const sample = await getSample();

  return (
    <div className="page landing">
      <SiteHeader />
      <main>
        <div className="opening">
          <div className="invite">
            <h1>
              <span>La Parole de Dieu.</span> <span>Dans ta poche.</span>{" "}
              <span>Chaque jour.</span>
            </h1>
            <p className="intro">
              Chaque matin, un verset de la Bible, de quoi le comprendre, une
              prière, une question à méditer et un geste à poser.
            </p>
            <Actions />
          </div>

          <Leaf
            content={sample.content ?? fallback}
            label="Exemple d’une journée"
          />
        </div>

        <section className="themes">
          <h2>Douze thèmes, un pas à la fois</h2>
          <ul>
            {themes.map((theme) => {
              const open = sample.themes.includes(theme);
              /* return <li key={theme} className={open ? 'open' : undefined}>{theme}{open && <span> disponible</span>}</li>; */
              return (
                <li key={theme} className={open ? "open" : undefined}>
                  {theme}
                </li>
              );
            })}
          </ul>
          <p className="intro">
            {themes.some((t) => !sample.themes.includes(t)) &&
              "Les autres thèmes ouvriront à mesure que leurs textes seront prêts. "}
            Chaque commentaire est relu avant d’être publié.
          </p>
        </section>

        <section className="promises">
          <div>
            <h2>Toute la Bible à lire</h2>
            <p>
              Les 66 livres de la Louis Segond 1910, avec la recherche, même
              sans compte. Avec un compte, gardez vos versets favoris.{" "}
              <Link href="/bible">Ouvrir la Bible</Link>
            </p>
          </div>
          <div>
            <h2>Bientôt</h2>
            <p>Un rappel chaque matin et la lecture sans connexion.</p>
          </div>
        </section>

        <section className="closing">
          <h2>Commencez par le verset d’aujourd’hui</h2>
          <Actions />
        </section>
      </main>
    </div>
  );
}
