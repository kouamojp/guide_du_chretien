import { z } from 'zod';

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
} as const;

export const goals = {
  dieu: 'Ma relation avec Dieu',
  paix: 'La paix intérieure',
  amour: "Trouver l'amour",
  discipline: 'La discipline',
  etudes: 'Mes études',
  business: 'Mon activité',
  finances: 'Mes finances',
  sante: 'Ma santé',
} as const;

export type Goal = keyof typeof goals;
export const goalKeys = Object.keys(goals) as [Goal, ...Goal[]];

function isTimeZone(value: string) {
  try {
    new Intl.DateTimeFormat('fr', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const email = z.string().trim().toLowerCase().pipe(z.email('Adresse e-mail invalide.').max(254));

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Indiquez votre prénom ou votre nom.').max(80, 'Ce nom est trop long.'),
  email,
  password: z
    .string()
    .min(8, 'Le mot de passe doit contenir au moins 8 caractères.')
    .max(200, 'Ce mot de passe est trop long.'),
  goal: z.enum(goalKeys, 'Choisissez un objectif.'),
  timezone: z.string().max(64).refine(isTimeZone, 'Fuseau horaire inconnu.'),
  consent: z.literal(true, "Votre accord est nécessaire pour créer un compte."),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Saisissez votre mot de passe.').max(200),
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

/** Les 12 thèmes de la page de présentation. */
export const themes = [
  'Foi', 'Amour', 'Paix', 'Richesse', 'Santé', 'Succès', 'Mariage', 'Discipline', 'Motivation', 'Leadership',
  'Combat spirituel', 'Prospérité divine',
] as const;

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

export interface AdminContent extends Omit<ContentInput, 'theme'> {
  id: number;
  theme: string;
  reference: string;
  verseText: string;
  reviewedBy: string | null;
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
}

export interface DailyContent {
  /** Date locale de l'utilisateur, AAAA-MM-JJ. */
  date: string;
  theme: string;
  verse: { reference: string; text: string; version: string };
  explanation: string;
  prayer: string;
  meditation: string;
  action: string;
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
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    out[key] ??= issue.message;
  }
  return out;
}

export interface ClientOptions {
  baseUrl: string;
  client: 'web' | 'mobile';
  getToken?: () => string | null;
}

/** Client HTTP commun au web et au mobile. */
export function createClient({ baseUrl, client, getToken }: ClientOptions) {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const token = getToken?.();
    let res: Response;
    try {
      res = await fetch(baseUrl + path, {
        method,
        headers: {
          'X-Client': client,
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError('Connexion impossible. Vérifiez votre réseau et réessayez.', 0);
    }
    if (res.status === 204) return undefined as T;
    const data = await res.json().catch(() => null);
    if (!res.ok || data === null) {
      throw new ApiError(data?.error ?? 'Le service ne répond pas. Réessayez dans un instant.', res.status, data?.fields);
    }
    return data as T;
  }

  return {
    register: (input: RegisterInput) => request<AuthResponse>('POST', '/auth/register', input),
    login: (input: LoginInput) => request<AuthResponse>('POST', '/auth/login', input),
    logout: () => request<void>('POST', '/auth/logout'),
    today: () => request<TodayResponse>('GET', '/today'),
    deleteAccount: () => request<void>('DELETE', '/me'),
    admin: {
      verse: (book: string, chapter: string, verse: string) =>
        request<{ text: string }>('GET', `/admin/verse?${new URLSearchParams({ book, chapter, verse })}`),
      createContent: (input: ContentInput) => request<AdminContent>('POST', '/admin/contents', input),
      updateContent: (id: number, input: ContentInput) => request<AdminContent>('PUT', `/admin/contents/${id}`, input),
      deleteContent: (id: number) => request<void>('DELETE', `/admin/contents/${id}`),
      schedule: (date: string, contentId: number) => request<void>('PUT', `/admin/schedule/${date}`, { contentId }),
      unschedule: (date: string) => request<void>('DELETE', `/admin/schedule/${date}`),
    },
  };
}

/** « lundi 28 décembre » à partir de AAAA-MM-JJ. */
export function formatDay(date: string) {
  return new Intl.DateTimeFormat('fr', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}
