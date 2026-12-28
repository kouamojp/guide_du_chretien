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

export type RegisterInput = z.input<typeof registerSchema>;
export type LoginInput = z.input<typeof loginSchema>;

export interface User {
  id: string;
  name: string;
  email: string;
  goal: Goal;
  timezone: string;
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
  };
}

/** « lundi 28 décembre » à partir de AAAA-MM-JJ. */
export function formatDay(date: string) {
  return new Intl.DateTimeFormat('fr', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}
