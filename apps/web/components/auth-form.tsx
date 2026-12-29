'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent, type InputHTMLAttributes } from 'react';
import {
  ApiError, fieldErrors, goalNames, loginSchema, registerSchema,
  type FieldErrors, type LoginInput, type RegisterInput,
} from '@gdc/shared';
import { api } from '@/lib/api';
import { localPath } from '@/lib/paths';
import { LangSwitch } from './lang-switch';
import { useT } from './lang-provider';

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
  const { lang, t } = useT();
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
      ? { ...values, language: lang, consent: values.consent === 'on', timezone: Intl.DateTimeFormat().resolvedOptions().timeZone }
      : values;
    const parsed = (registering ? registerSchema : loginSchema).safeParse(input);
    setMessage('');
    if (!parsed.success) {
      const found = fieldErrors(parsed.error, lang);
      setErrors(found);
      (form.elements.namedItem(Object.keys(found)[0] ?? '') as HTMLElement | null)?.focus();
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const { user } = await (registering ? api.register(input as RegisterInput) : api.login(input as LoginInput));
      const home = localPath('/', user.language ?? lang);
      // Le compte est dans l'autre langue : toute la page change.
      if (user.language && user.language !== lang) window.location.assign(user.isAdmin ? '/admin' : home);
      else {
        router.replace(user.isAdmin ? '/admin' : home);
        router.refresh();
      }
    } catch (e) {
      const error = e instanceof ApiError ? e : new ApiError(t.errors.unknown, 0);
      setErrors(error.fields);
      if (Object.keys(error.fields).length === 0) setMessage(error.message);
      setBusy(false);
    }
  }

  return (
    <div className="page narrow">
      <header className="bar">
        <Link className="brand" href={localPath('/', lang)}>{t.brand}</Link>
        <nav className="nav" aria-label={t.nav.label}><LangSwitch /></nav>
      </header>
      <main>
        <h1 className="form-title">{registering ? t.signUp : t.signIn}</h1>
        <form onSubmit={submit} method="post" noValidate>
          {registering && <Field label={t.auth.name} name="name" autoComplete="name" error={errors.name} />}
          <Field label={t.auth.email} name="email" type="email" autoComplete="email" error={errors.email} />
          <div className="password">
            <Field
              label={t.auth.password} name="password" type={shown ? 'text' : 'password'} error={errors.password}
              autoComplete={registering ? 'new-password' : 'current-password'} autoCapitalize="none" spellCheck={false}
              hint={registering ? t.auth.passwordHint : undefined}
            />
            <button type="button" className="link" aria-controls="password" aria-label={shown ? t.auth.hidePassword : t.auth.showPassword} onClick={() => setShown(!shown)}>
              {shown ? t.auth.hide : t.auth.show}
            </button>
          </div>
          {registering && (
            <>
              <div className="field">
                <label htmlFor="goal">{t.auth.goal}</label>
                <select id="goal" name="goal" defaultValue="" aria-invalid={!!errors.goal} aria-describedby={errors.goal ? 'goal-note' : undefined}>
                  <option value="" disabled>{t.auth.choose}</option>
                  {Object.entries(goalNames[lang]).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
                {errors.goal && <p id="goal-note" className="error">{errors.goal}</p>}
              </div>
              <div>
                <label className="check small">
                  <input type="checkbox" name="consent" aria-invalid={!!errors.consent} aria-describedby={errors.consent ? 'consent-note' : undefined} />
                  <span>{t.auth.consent}</span>
                </label>
                {errors.consent && <p id="consent-note" className="error">{errors.consent}</p>}
              </div>
            </>
          )}
          {message && <p className="error" role="alert">{message}</p>}
          <button className="button" disabled={busy}>
            {busy ? t.wait : registering ? t.signUp : t.signIn}
          </button>
        </form>
        <p className="small switch">
          {registering ? t.auth.already : t.auth.notYet}{' '}
          <Link href={localPath(registering ? '/connexion' : '/inscription', lang)}>{registering ? t.signIn : t.signUp}</Link>
        </p>
      </main>
    </div>
  );
}
