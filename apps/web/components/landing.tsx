import Link from "next/link";
import {
  dictionaries, placeName, themeName, themes,
  type Dictionary, type Lang, type SampleResponse,
} from "@gdc/shared";
import { Leaf } from "@/components/leaf";
import { SiteHeader } from "@/components/site-header";
import { getT } from "@/lib/i18n";
import { localPath } from "@/lib/paths";

/** Sans contenu publié, la page montre le verset seul et explique ce qui l'accompagne. */
function fallback(lang: Lang): NonNullable<SampleResponse["content"]> {
  const place = { book: "PSA", chapter: 119, verse: 105 };
  return {
    theme: "Foi",
    verse: {
      place,
      reference: placeName(place, lang),
      text: "Ta parole est une lampe à mes pieds, Et une lumière sur mon sentier.",
      version: dictionaries[lang].bibleVersion,
    },
    ...dictionaries[lang].landing.sample,
    reviewed: true,
  };
}

async function getSample(lang: Lang): Promise<SampleResponse> {
  try {
    const res = await fetch(
      `${process.env.API_URL ?? "http://localhost:4000"}/sample`,
      { headers: { "Accept-Language": lang }, cache: "no-store" },
    );
    if (res.ok) return (await res.json()) as SampleResponse;
  } catch {
    // La page d'accueil reste lisible même si l'API ne répond pas.
  }
  return { content: null, themes: [] };
}

function Actions({ lang, t }: { lang: Lang; t: Dictionary }) {
  return (
    <div className="actions">
      <Link className="button" href={localPath("/inscription", lang)}>
        {t.signUp}
      </Link>
      <Link className="button quiet" href={localPath("/connexion", lang)}>
        {t.signIn}
      </Link>
    </div>
  );
}

export async function Landing() {
  const { lang, t } = await getT();
  const sample = await getSample(lang);

  return (
    <div className="page landing">
      <SiteHeader />
      <main>
        <div className="opening">
          <div className="invite">
            <h1>
              {t.landing.title.map((line) => (
                <span key={line}>{line} </span>
              ))}
            </h1>
            <p className="intro">{t.landing.intro}</p>
            <Actions lang={lang} t={t} />
          </div>

          <Leaf
            content={sample.content ?? fallback(lang)}
            commentaryLang={sample.content ? "fr" : lang}
            label={t.landing.example}
          />
        </div>

        <section className="themes">
          <h2>{t.landing.themes}</h2>
          <ul>
            {themes.map((theme) => (
              <li
                key={theme}
                className={sample.themes.includes(theme) ? "open" : undefined}
              >
                {themeName(theme, lang)}
              </li>
            ))}
          </ul>
          <p className="intro">
            {themes.some((theme) => !sample.themes.includes(theme)) &&
              `${t.landing.moreThemes} `}
            {t.landing.reviewed}
          </p>
        </section>

        <section className="promises">
          <div>
            <h2>{t.landing.bibleTitle}</h2>
            <p>
              {t.landing.bibleText}{" "}
              <Link href={localPath("/bible", lang)}>{t.openBible}</Link>
            </p>
          </div>
          <div>
            <h2>{t.landing.soonTitle}</h2>
            <p>{t.landing.soonText}</p>
          </div>
        </section>

        <section className="closing">
          <h2>{t.landing.closing}</h2>
          <Actions lang={lang} t={t} />
        </section>
      </main>
    </div>
  );
}
