'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export const texts = [
  { name: 'explanation', label: 'Comprendre', hint: "Le contexte du passage, en quelques phrases simples." },
  { name: 'prayer', label: 'Prier', hint: undefined },
  { name: 'meditation', label: 'Méditer', hint: "Une question à se poser." },
  { name: 'action', label: "Agir aujourd’hui", hint: 'Un geste concret, faisable dans la journée.' },
] as const;

export function Field({ name, label, hint, error, children }: {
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

/** Prévient avant de quitter un texte non enregistré, par un lien ou en fermant l'onglet. */
export function useUnsaved() {
  const dirty = useRef(false);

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
  return dirty;
}
