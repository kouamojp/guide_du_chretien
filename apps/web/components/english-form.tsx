'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { ApiError, fieldErrors, frenchSpacing, translationSchema, type AdminContent, type FieldErrors } from '@gdc/shared';
import { api } from '@/lib/api';
import { Field, texts, useUnsaved } from './admin-field';

/** Relecture du commentaire anglais, avec le français en regard. */
export function EnglishForm({ content }: { content: AdminContent }) {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const dirty = useUnsaved();
  const { english, englishVerse } = content;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const parsed = translationSchema.safeParse({
      ...Object.fromEntries(new FormData(form)),
      reviewed: submitter ? submitter.value === 'publier' : !!english?.reviewed,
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
      await api.admin.saveEnglish(content.id, parsed.data);
      dirty.current = false;
      router.push('/admin?etat=anglais');
      router.refresh();
    } catch (e) {
      const error = e instanceof ApiError ? e : new ApiError('Une erreur est survenue.', 0);
      setErrors(error.fields);
      setMessage(error.message);
      setBusy(false);
    }
  }

  const publish = (
    <button key="publier" className="button" value="publier" disabled={busy}>
      {english?.reviewed ? 'Enregistrer et laisser publié' : 'Valider et publier'}
    </button>
  );
  const draft = (
    <button key="brouillon" className="button quiet" value="brouillon" disabled={busy}>
      {english?.reviewed ? 'Repasser en brouillon' : 'Enregistrer le brouillon'}
    </button>
  );

  return (
    <>
      <p className="small back"><Link href="/admin?etat=anglais">Retour aux contenus</Link></p>
      <h1 className="admin-title">{englishVerse.reference}, version anglaise</h1>
      <p className="small">
        {!english ? 'Pas encore écrite' : !english.reviewed ? 'Brouillon, à relire'
          : `Publiée${english.reviewedBy ? `, relue par ${english.reviewedBy}` : ''}`}
        {'. '}
        <Link href={`/admin/contenus/${content.id}`}>Version française ({content.reviewed ? 'publiée' : 'à relire'})</Link>
      </p>
      <form onSubmit={submit} onChange={() => { dirty.current = true; }} method="post" noValidate>
        <div className="pair">
          <p className="preview">{content.verseText}</p>
          <p className="preview" lang="en">{englishVerse.text}</p>
        </div>
        {texts.map(({ name, label }) => (
          <div key={name} className="pair">
            <div>
              <h2>{label}</h2>
              <p className="small">{frenchSpacing(content[name])}</p>
            </div>
            <Field name={name} label={`${label}, en anglais`} error={errors[name]}>
              {(props) => (
                <textarea {...props} lang="en" rows={name === 'explanation' || name === 'prayer' ? 7 : 3} defaultValue={english?.[name]} />
              )}
            </Field>
          </div>
        ))}
        {message && <p className="error" role="alert">{message}</p>}
        {/* La touche Entrée active le premier bouton : il garde l'état actuel du texte. */}
        <div className="actions">{english?.reviewed ? [publish, draft] : [draft, publish]}</div>
      </form>
    </>
  );
}
