'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type InputHTMLAttributes } from 'react';
import {
  ApiError, fieldErrors, goals, loginSchema, registerSchema,
  type FieldErrors, type LoginInput, type RegisterInput,
} from '@gdc/shared';
import { api } from '@/lib/api';

function Field({ label, name, error, hint, ...input }: {
  label: string; name: string; error?: string; hint?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} aria-invalid={!!error} aria-describedby={error || hint ? `${name}-note` : undefined} {...input} />
      {(error || hint) && <p id={`${name}-note`} className={error ? 'error' : 'hint'}>{error ?? hint}</p>}
    </div>
  );
}

export function AuthForm({ mode }: { mode: 'register' | 'login' }) {
  const registering = mode === 'register';
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const input = registering
      ? { ...values, consent: values.consent === 'on', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }
      : values;
    const parsed = (registering ? registerSchema : loginSchema).safeParse(input);
    setMessage('');
    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      (form.elements.namedItem(Object.keys(found)[0] ?? '') as HTMLElement | null)?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const { user } = await (registering ? api.register(input as RegisterInput) : api.login(input as LoginInput));
      router.replace(user.isAdmin ? '/admin' : '/');
      router.refresh();
    } catch (e) {
      const error = e instanceof ApiError ? e : new ApiError('Une erreur est survenue.', 0);
      setErrors(error.fields);
      if (Object.keys(error.fields).length === 0) setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <div className="page narrow">
      <header className="bar"><Link className="brand" href="/">Le Guide du Chrétien</Link></header>
      <main>
        <h1 className="form-title">{registering ? 'Créer mon compte' : 'Se connecter'}</h1>
        <form onSubmit={submit} method="post" noValidate>
          {registering && <Field label="Prénom ou nom" name="name" autoComplete="name" error={errors.name} />}
          <Field label="Adresse e-mail" name="email" type="email" autoComplete="email" error={errors.email} />
          <div className="password">
            <Field
              label="Mot de passe" name="password" type={shown ? 'text' : 'password'} error={errors.password}
              autoComplete={registering ? 'new-password' : 'current-password'} autoCapitalize="none" spellCheck={false}
              hint={registering ? '8 caractères minimum.' : undefined}
            />
            <button type="button" className="link" aria-controls="password" onClick={() => setShown(!shown)}>
              {shown ? 'Masquer' : 'Afficher'}<span className="sr-only"> le mot de passe</span>
            </button>
          </div>
          {registering && (
            <>
              <div className="field">
                <label htmlFor="goal">Mon objectif principal</label>
                <select id="goal" name="goal" defaultValue="" aria-invalid={!!errors.goal} aria-describedby={errors.goal ? 'goal-note' : undefined}>
                  <option value="" disabled>Choisir</option>
                  {Object.entries(goals).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                {errors.goal && <p id="goal-note" className="error">{errors.goal}</p>}
              </div>
              <div>
                <label className="check small">
                  <input type="checkbox" name="consent" aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'consent-note' : undefined} />
                  <span>
                    J’accepte que mon nom, mon e-mail et mon objectif soient enregistrés pour utiliser l’application.
                    Je peux supprimer mon compte à tout moment.
                  </span>
                </label>
                {errors.consent && <p id="consent-note" className="error">{errors.consent}</p>}
              </div>
            </>
          )}
          {message && <p className="error" role="alert">{message}</p>}
          <button className="button" disabled={busy}>
            {busy ? 'Un instant...' : registering ? 'Créer mon compte' : 'Se connecter'}
          </button>
        </form>
        <p className="small switch">
          {registering ? 'Déjà inscrit ? ' : 'Pas encore de compte ? '}
          <Link href={registering ? '/connexion' : '/inscription'}>{registering ? 'Se connecter' : 'Créer mon compte'}</Link>
        </p>
      </main>
    </div>
  );
}
