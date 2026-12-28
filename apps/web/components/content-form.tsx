'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError, bookNames, contentSchema, fieldErrors, themes, type AdminContent, type FieldErrors } from '@gdc/shared';
import { api } from '@/lib/api';

const texts = [
  { name: 'explanation', label: 'Comprendre', hint: "Le contexte du passage, en quelques phrases simples." },
  { name: 'prayer', label: 'Prier', hint: undefined },
  { name: 'meditation', label: 'Méditer', hint: "Une question à se poser." },
  { name: 'action', label: "Agir aujourd’hui", hint: 'Un geste concret, faisable dans la journée.' },
] as const;

function Field({ name, label, hint, error, children }: {
  name: string; label: string; hint?: string; error?: string;
  children: (props: { id: string; name: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => ReactNode;
}) {
  const note = error ?? hint;
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {children({ id: name, name, 'aria-invalid': !!error, 'aria-describedby': note ? `${name}-note` : undefined })}
      {note && <p id={`${name}-note`} className={error ? 'error' : 'hint'}>{note}</p>}
    </div>
  );
}

export function ContentForm({ content }: { content?: AdminContent }) {
  const router = useRouter();
  const [place, setPlace] = useState({
    book: content?.book ?? '', chapter: String(content?.chapter ?? ''), verse: String(content?.verse ?? ''),
  });
  const [preview, setPreview] = useState(content?.verseText ?? '');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const { book, chapter, verse } = place;
  const dirty = useRef(false);

  // Prévient avant de quitter un texte non enregistré, par un lien ou en fermant l'onglet.
  useEffect(() => {
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      const link = (e.target as Element).closest('a[href]');
      if (!link || !dirty.current || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (window.confirm('Quitter sans enregistrer vos modifications ?')) {
        dirty.current = false;
      } else {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', onUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, []);

  useEffect(() => {
    if (!book || !chapter || !verse) {
      setPreview('');
      return;
    }
    let current = true;
    const timer = setTimeout(async () => {
      const text = await api.admin.verse(book, chapter, verse).then((v) => v.text, (e) =>
        e instanceof ApiError ? e.message : 'Une erreur est survenue.');
      if (current) setPreview(text);
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [book, chapter, verse]);

  function fail(e: unknown) {
    const error = e instanceof ApiError ? e : new ApiError('Une erreur est survenue.', 0);
    setErrors(error.fields);
    setMessage(error.message);
    setBusy(false);
  }

  function done() {
    dirty.current = false;
    router.push('/admin');
    router.refresh();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const parsed = contentSchema.safeParse({
      ...Object.fromEntries(new FormData(form)),
      reviewed: submitter ? submitter.value === 'publier' : !!content?.reviewed,
    });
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
      await (content ? api.admin.updateContent(content.id, parsed.data) : api.admin.createContent(parsed.data));
      done();
    } catch (e) {
      fail(e);
    }
  }

  async function remove() {
    if (!content || !window.confirm(`Supprimer définitivement le contenu sur ${content.reference} ?`)) return;
    setBusy(true);
    try {
      await api.admin.deleteContent(content.id);
      done();
    } catch (e) {
      fail(e);
    }
  }

  const publish = (
    <button key="publier" className="button" value="publier" disabled={busy}>
      {content?.reviewed ? 'Enregistrer et laisser publié' : 'Valider et publier'}
    </button>
  );
  const draft = (
    <button key="brouillon" className="button quiet" value="brouillon" disabled={busy}>
      {content?.reviewed ? 'Repasser en brouillon' : 'Enregistrer le brouillon'}
    </button>
  );

  return (
    <>
      <p className="small back"><Link href="/admin">Retour aux contenus</Link></p>
      <h1 className="admin-title">{content ? content.reference : 'Nouveau contenu'}</h1>
      {content && (
        <p className="small">
          {content.reviewed ? `Publié${content.reviewedBy ? `, relu par ${content.reviewedBy}` : ''}` : 'Brouillon, à relire'}
        </p>
      )}
      <form onSubmit={submit} onChange={() => { dirty.current = true; }} method="post" noValidate className="content-form">
        <Field name="theme" label="Thème" error={errors.theme}>
          {(props) => (
            <select {...props} defaultValue={content?.theme ?? ''}>
              <option value="" disabled>Choisir</option>
              {themes.map((t) => <option key={t}>{t}</option>)}
            </select>
          )}
        </Field>
        <div className="reference">
          <Field name="book" label="Livre" error={errors.book}>
            {(props) => (
              <select {...props} value={book} onChange={(e) => setPlace({ ...place, book: e.target.value })}>
                <option value="" disabled>Choisir</option>
                {Object.entries(bookNames).map(([code, name]) => <option key={code} value={code}>{name}</option>)}
              </select>
            )}
          </Field>
          <Field name="chapter" label="Chapitre" error={errors.chapter}>
            {(props) => (
              <input {...props} inputMode="numeric" autoComplete="off" value={chapter}
                onChange={(e) => setPlace({ ...place, chapter: e.target.value })} />
            )}
          </Field>
          <Field name="verse" label="Verset" error={errors.verse}>
            {(props) => (
              <input {...props} inputMode="numeric" autoComplete="off" value={verse}
                onChange={(e) => setPlace({ ...place, verse: e.target.value })} />
            )}
          </Field>
        </div>
        <p className="preview" aria-live="polite">{preview || 'Le texte du verset apparaîtra ici.'}</p>
        {texts.map(({ name, label, hint }) => (
          <Field key={name} name={name} label={label} hint={hint} error={errors[name]}>
            {(props) => <textarea {...props} rows={name === 'explanation' || name === 'prayer' ? 6 : 3} defaultValue={content?.[name]} />}
          </Field>
        ))}
        {message && <p className="error" role="alert">{message}</p>}
        {/* La touche Entrée active le premier bouton : il garde l'état actuel du contenu. */}
        <div className="actions">{content?.reviewed ? [publish, draft] : [draft, publish]}</div>
      </form>
      {content && !content.reviewed && (
        <button className="link remove" onClick={remove} disabled={busy}>Supprimer ce contenu</button>
      )}
    </>
  );
}
