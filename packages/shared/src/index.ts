import { z } from 'zod';
import { dictionaries, errorText, langs, type ErrorKey, type Lang } from './i18n';

export * from './i18n';
export * from './verse-map';

/** Palette reprise de la page de présentation. */
export const colors = {
  night: '#0A0608',
  surface: '#16121A',
  surfaceRaised: '#1E1826',
  gold: '#C9A84C',
  goldLight: '#E8C97A',
  purple: '#2D1B69',
  ivory: '#F5F0E8',
  ivoryDim: '#C8BFA8',
  error: '#F2A3A3',
  /** Bord des champs. */
  line: '#6D6470',
  /** Encres de la page ivoire : titres, texte, texte secondaire. */
  crimson: '#8B1A2A',
  ink: '#1E1826',
  inkDim: '#5A5062',
} as const;

export const goals = {
  dieu: 'Ma relation avec Dieu',
  paix: 'La paix intérieure',
  amour: "Trouver l’amour",
  discipline: 'La discipline',
  etudes: 'Mes études',
  business: 'Mon activité',
  finances: 'Mes finances',
  sante: 'Ma santé',
} as const;

export type Goal = keyof typeof goals;

const goalsEn: Record<Goal, string> = {
  dieu: 'My relationship with God',
  paix: 'Inner peace',
  amour: 'Finding love',
  discipline: 'Discipline',
  etudes: 'My studies',
  business: 'My business',
  finances: 'My finances',
  sante: 'My health',
};
export const goalNames: Record<Lang, Record<Goal, string>> = { fr: goals, en: goalsEn };

export const goalKeys = Object.keys(goals) as [Goal, ...Goal[]];

function isTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat('fr', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Les messages des formulaires publics sont des clés, traduites par fieldErrors. */
const key = (name: ErrorKey) => name;

const email = z.string().trim().toLowerCase().pipe(z.email(key('emailInvalid')).max(254));

export const registerSchema = z.object({
  name: z.string().trim().min(1, key('nameMissing')).max(80, key('nameLong')),
  email,
  password: z
    .string()
    .min(8, key('passwordShort'))
    .max(200, key('passwordLong')),
  goal: z.enum(goalKeys, key('goalMissing')),
  timezone: z.string().max(64).refine(isTimeZone, key('timezoneUnknown')),
  consent: z.literal(true, key('consentMissing')),
  /** Langue de l'interface au moment de l'inscription. */
  language: z.enum(langs).optional(),
});

export const languageSchema = z.object({ language: z.enum(langs) });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, key('passwordMissing')).max(200),
});

/** Livres dans l'ordre de la Bible, avec les codes de la table bible_verses. */
export const bookNames: Record<string, string> = {
  GEN: 'Genèse', EXO: 'Exode', LEV: 'Lévitique', NUM: 'Nombres', DEU: 'Deutéronome', JOS: 'Josué', JDG: 'Juges', RUT: 'Ruth',
  '1SA': '1 Samuel', '2SA': '2 Samuel', '1KI': '1 Rois', '2KI': '2 Rois', '1CH': '1 Chroniques', '2CH': '2 Chroniques',
  EZR: 'Esdras', NEH: 'Néhémie', EST: 'Esther', JOB: 'Job', PSA: 'Psaumes', PRO: 'Proverbes', ECC: 'Ecclésiaste',
  SOL: 'Cantique des cantiques', ISA: 'Ésaïe', JER: 'Jérémie', LAM: 'Lamentations', EZE: 'Ézéchiel', DAN: 'Daniel', HOS: 'Osée',
  JOE: 'Joël', AMO: 'Amos', OBA: 'Abdias', JON: 'Jonas', MIC: 'Michée', NAH: 'Nahum', HAB: 'Habacuc', ZEP: 'Sophonie',
  HAG: 'Aggée', ZEC: 'Zacharie', MAL: 'Malachie',
  MAT: 'Matthieu', MAR: 'Marc', LUK: 'Luc', JOH: 'Jean', ACT: 'Actes', ROM: 'Romains', '1CO': '1 Corinthiens', '2CO': '2 Corinthiens',
  GAL: 'Galates', EPH: 'Éphésiens', PHI: 'Philippiens', COL: 'Colossiens', '1TH': '1 Thessaloniciens', '2TH': '2 Thessaloniciens',
  '1TI': '1 Timothée', '2TI': '2 Timothée', TIT: 'Tite', PHM: 'Philémon', HEB: 'Hébreux', JAM: 'Jacques', '1PE': '1 Pierre',
  '2PE': '2 Pierre', '1JO': '1 Jean', '2JO': '2 Jean', '3JO': '3 Jean', JUD: 'Jude', REV: 'Apocalypse',
};

const bookNamesEn: Record<string, string> = {
  GEN: 'Genesis', EXO: 'Exodus', LEV: 'Leviticus', NUM: 'Numbers', DEU: 'Deuteronomy', JOS: 'Joshua', JDG: 'Judges', RUT: 'Ruth',
  '1SA': '1 Samuel', '2SA': '2 Samuel', '1KI': '1 Kings', '2KI': '2 Kings', '1CH': '1 Chronicles', '2CH': '2 Chronicles',
  EZR: 'Ezra', NEH: 'Nehemiah', EST: 'Esther', JOB: 'Job', PSA: 'Psalms', PRO: 'Proverbs', ECC: 'Ecclesiastes',
  SOL: 'Song of Solomon', ISA: 'Isaiah', JER: 'Jeremiah', LAM: 'Lamentations', EZE: 'Ezekiel', DAN: 'Daniel', HOS: 'Hosea',
  JOE: 'Joel', AMO: 'Amos', OBA: 'Obadiah', JON: 'Jonah', MIC: 'Micah', NAH: 'Nahum', HAB: 'Habakkuk', ZEP: 'Zephaniah',
  HAG: 'Haggai', ZEC: 'Zechariah', MAL: 'Malachi',
  MAT: 'Matthew', MAR: 'Mark', LUK: 'Luke', JOH: 'John', ACT: 'Acts', ROM: 'Romans', '1CO': '1 Corinthians', '2CO': '2 Corinthians',
  GAL: 'Galatians', EPH: 'Ephesians', PHI: 'Philippians', COL: 'Colossians', '1TH': '1 Thessalonians', '2TH': '2 Thessalonians',
  '1TI': '1 Timothy', '2TI': '2 Timothy', TIT: 'Titus', PHM: 'Philemon', HEB: 'Hebrews', JAM: 'James', '1PE': '1 Peter',
  '2PE': '2 Peter', '1JO': '1 John', '2JO': '2 John', '3JO': '3 John', JUD: 'Jude', REV: 'Revelation',
};

const booksByLang: Record<Lang, Record<string, string>> = { fr: bookNames, en: bookNamesEn };
export const bookName = (book: string, lang: Lang) => booksByLang[lang][book] ?? book;

/** Les 12 thèmes de la page de présentation. */
export const themes = [
  'Foi', 'Amour', 'Paix', 'Richesse', 'Santé', 'Succès', 'Mariage', 'Discipline', 'Motivation', 'Leadership',
  'Combat spirituel', 'Prospérité divine',
] as const;

const themesEn: Record<(typeof themes)[number], string> = {
  Foi: 'Faith', Amour: 'Love', Paix: 'Peace', Richesse: 'Wealth', Santé: 'Health', Succès: 'Success', Mariage: 'Marriage',
  Discipline: 'Discipline', Motivation: 'Motivation', Leadership: 'Leadership', 'Combat spirituel': 'Spiritual warfare',
  'Prospérité divine': 'Divine prosperity',
};
/** Le nom français identifie le thème dans la base ; seul l'affichage est traduit. */
export const themeName = (theme: string, lang: Lang) =>
  (lang === 'en' ? (themesEn as Record<string, string>)[theme] : undefined) ?? theme;

const longText = z.string().trim().min(1, 'Ce texte est obligatoire.').max(3000, 'Ce texte dépasse 3 000 caractères.');
const position = (message: string) => z.coerce.number(message).int(message).min(1, message).max(200, message);

export const contentSchema = z.object({
  theme: z.enum(themes, 'Choisissez un thème.'),
  book: z.string('Choisissez un livre.').refine((b) => Object.hasOwn(bookNames, b), 'Choisissez un livre.'),
  chapter: position('Chapitre invalide.'),
  verse: position('Verset invalide.'),
  explanation: longText,
  prayer: longText,
  meditation: longText,
  action: longText,
  /** true : relu et publié. false : brouillon, jamais servi en production. */
  reviewed: z.boolean(),
});

export type ContentInput = z.output<typeof contentSchema>;

/** Commentaire anglais d'un contenu. Il est relu et publié à part du français. */
export const translationSchema = contentSchema.pick({
  explanation: true, prayer: true, meditation: true, action: true, reviewed: true,
});

export type TranslationInput = z.output<typeof translationSchema>;

export interface AdminContent extends Omit<ContentInput, 'theme'> {
  id: number;
  theme: string;
  reference: string;
  verseText: string;
  reviewedBy: string | null;
  /** null tant qu'aucun texte anglais n'a été écrit. */
  english: (TranslationInput & { reviewedBy: string | null }) | null;
  englishVerse: { reference: string; text: string };
  /** Dernière date attribuée, passée ou à venir. */
  lastDate: string | null;
}

export interface AdminOverview {
  contents: AdminContent[];
  accounts: number;
}

export interface ScheduleDay {
  date: string;
  /** true si la journée a déjà commencé quelque part : son verset ne change plus. */
  locked: boolean;
  /** null : le contenu sera choisi automatiquement. */
  content: { id: number; theme: string; reference: string; reviewed: boolean } | null;
}

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof loginSchema>;

export interface User {
  id: string;
  name: string;
  email: string;
  goal: Goal;
  timezone: string;
  isAdmin: boolean;
  /** null tant que le compte n'a pas de langue enregistrée. */
  language: Lang | null;
}

export interface DailyContent {
  /** Date locale de l'utilisateur, AAAA-MM-JJ. */
  date: string;
  theme: string;
  /** Dans la numérotation de la langue demandée. `lang` est la langue du texte. */
  verse: { place: Required<BiblePlace>; reference: string; text: string; version: string; lang: Lang };
  explanation: string;
  prayer: string;
  meditation: string;
  action: string;
  /** Langue du commentaire : le français remplace un texte anglais absent ou non relu. */
  commentaryLang: Lang;
  /** false tant qu'un relecteur n'a pas validé le contenu. */
  reviewed: boolean;
}

/** Aperçu public pour la page d'accueil. */
export interface SampleResponse {
  /** null tant qu'aucun contenu n'est publié. */
  content: Omit<DailyContent, 'date'> | null;
  /** Thèmes qui ont déjà au moins un contenu. */
  themes: string[];
}

export interface TodayResponse {
  user: User;
  content: DailyContent;
  /** true si le verset du jour est dans les favoris. */
  favorite: boolean;
}

export interface Favorite {
  book: string;
  chapter: number;
  verse: number;
  text: string;
  /** Langue du texte : un verset absent de la Bible anglaise reste en français. */
  lang: Lang;
}

export interface AuthResponse {
  user: User;
  /** Absent sur le web, où la session passe par un cookie httpOnly. */
  token?: string;
}

export type FieldErrors = Record<string, string>;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fields: FieldErrors = {},
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** Premier message d'erreur de chaque champ. */
export function fieldErrors(error: z.ZodError, lang: Lang = 'fr'): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    out[key] ??= errorText(lang, issue.message);
  }
  return out;
}

export interface ClientOptions {
  baseUrl: string;
  client: 'web' | 'mobile';
  getToken?: () => string | null;
  /** Langue des messages, lue à chaque appel. */
  getLang?: () => Lang;
}

/** Client HTTP commun au web et au mobile. */
export function createClient({ baseUrl, client, getToken, getLang = () => 'fr' }: ClientOptions) {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const token = getToken?.();
    const lang = getLang();
    const { errors } = dictionaries[lang];
    let res: Response;
    try {
      res = await fetch(baseUrl + path, {
        method,
        headers: {
          'X-Client': client,
          'Accept-Language': lang,
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(errors.network, 0);
    }
    if (res.status === 204) return undefined as T;
    const data = await res.json().catch(() => null);
    if (!res.ok || data === null) {
      throw new ApiError(data?.error ?? errors.unavailable, res.status, data?.fields);
    }
    return data as T;
  }

  return {
    register: (input: RegisterInput) => request<AuthResponse>('POST', '/auth/register', input),
    login: (input: LoginInput) => request<AuthResponse>('POST', '/auth/login', input),
    logout: () => request<void>('POST', '/auth/logout'),
    today: () => request<TodayResponse>('GET', '/today'),
    setLanguage: (language: Lang) => request<void>('PUT', '/me/language', { language }),
    deleteAccount: () => request<void>('DELETE', '/me'),
    bible: {
      books: () => request<BibleBook[]>('GET', '/bible'),
      chapter: (book: string, chapter: number) => request<BibleChapter>('GET', `/bible/${book}/${chapter}`),
      search: (q: string, page = 1) =>
        request<BibleSearch>('GET', `/bible/search?${new URLSearchParams({ q, page: String(page) })}`),
    },
    favorites: {
      list: () => request<Favorite[]>('GET', '/favorites'),
      chapter: (book: string, chapter: number) =>
        request<Favorite[]>('GET', `/favorites?${new URLSearchParams({ book, chapter: String(chapter) })}`),
      set: (book: string, chapter: number, verse: number, kept: boolean) =>
        request<void>(kept ? 'PUT' : 'DELETE', `/favorites/${book}/${chapter}/${verse}`),
    },
    admin: {
      verse: (book: string, chapter: string, verse: string) =>
        request<{ text: string }>('GET', `/admin/verse?${new URLSearchParams({ book, chapter, verse })}`),
      createContent: (input: ContentInput) => request<AdminContent>('POST', '/admin/contents', input),
      updateContent: (id: number, input: ContentInput) => request<AdminContent>('PUT', `/admin/contents/${id}`, input),
      saveEnglish: (id: number, input: TranslationInput) => request<AdminContent>('PUT', `/admin/contents/${id}/en`, input),
      deleteContent: (id: number) => request<void>('DELETE', `/admin/contents/${id}`),
      schedule: (date: string, contentId: number) => request<void>('PUT', `/admin/schedule/${date}`, { contentId }),
      unschedule: (date: string) => request<void>('DELETE', `/admin/schedule/${date}`),
    },
  };
}

/** « lundi 28 décembre » ou « Monday, December 28 » à partir de AAAA-MM-JJ. */
export function formatDay(date: string, lang: Lang = 'fr') {
  const text = new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'fr', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(`${date}T00:00:00Z`));
  return lang === 'fr' ? text.replace(/ 1 /, ' 1er ') : text;
}

/** Espaces insécables et apostrophes courbes : « ? » ne passe jamais seul à la ligne. */
export function frenchSpacing(text: string) {
  return text.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/'/g, '’');
}

export interface BibleBook {
  book: string;
  chapters: number;
}

export interface BiblePlace {
  book: string;
  chapter: number;
  verse?: number;
}

export interface BibleChapter extends BibleBook {
  chapter: number;
  verses: { verse: number; text: string }[];
  previous: BiblePlace | null;
  next: BiblePlace | null;
}

export interface BibleSearch {
  /** Passage reconnu dans la recherche, comme « Jean 3:16 ». */
  reference: BiblePlace | null;
  total: number;
  page: number;
  pages: number;
  results: { book: string; chapter: number; verse: number; text: string }[];
}

/** Sans majuscules ni accents. */
export const simplify = (text: string) =>
  text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe');

/** Mots cherchés, simplifiés. Les lettres seules (« l' », « d' ») sont ignorées. */
export const searchWords = (query: string) =>
  [...new Set(simplify(query).match(/[a-z0-9]{2,}/g) ?? [])].slice(0, 6);

/** Adresse d'un livre : « 1-corinthiens », « 1-corinthians ». */
export const bookSlug = (book: string, lang: Lang = 'fr') => simplify(bookName(book, lang)).replace(/[^a-z0-9]+/g, '-');
export const bookFromSlug = (slug: string, lang: Lang = 'fr') => Object.keys(bookNames).find((b) => bookSlug(b, lang) === slug);

/** « Jean 3:16 » ou « John 3:16 ». */
export const placeName = (p: BiblePlace, lang: Lang) =>
  `${lang === 'en' && p.book === 'PSA' ? 'Psalm' : bookName(p.book, lang)} ${p.chapter}${p.verse ? `:${p.verse}` : ''}`;

/** Reconnaît « Jean 3:16 », « 1 cor 13 » ou « psaume 23.4 », avec les noms de la langue demandée. */
export function parseReference(query: string, lang: Lang = 'fr'): BiblePlace | null {
  const m = /^\s*([1-3]?)\s*([a-z][a-z ]*?)\.?\s*(\d{1,3})(?:\s*[:.,v]\s*(\d{1,3}))?\s*$/.exec(simplify(query));
  if (!m) return null;
  const wanted = (m[1] ? `${m[1]} ` : '') + m[2]!.trim();
  const names = Object.entries(booksByLang[lang]).map(([book, name]) => [book, simplify(name)] as const);
  const found = names.find(([, n]) => n === wanted) ?? (m[2]!.length > 1 ? names.find(([, n]) => n.startsWith(wanted)) : undefined);
  return found ? { book: found[0], chapter: Number(m[3]), ...(m[4] ? { verse: Number(m[4]) } : {}) } : null;
}

/** Découpe un texte en morceaux, en repérant les mots trouvés par la recherche. */
export function markWords(text: string, query: string) {
  const words = searchWords(query);
  return text.split(/([\p{L}\p{N}]+)/u).filter(Boolean).map((part) => {
    const simple = simplify(part);
    return { part, found: words.some((w) => simple.startsWith(w)) };
  });
}

/** Met en forme un commentaire selon les usages typographiques de sa langue. */
export const typeset = (text: string, lang: Lang) => (lang === 'fr' ? frenchSpacing(text) : text.replaceAll("'", '’'));
