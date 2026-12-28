'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError, formatDay, type ScheduleDay } from '@gdc/shared';
import { api } from '@/lib/api';

export function Schedule({ days, contents }: {
  days: ScheduleDay[];
  contents: { id: number; theme: string; reference: string }[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [status, setStatus] = useState<{ date: string; text: string; failed: boolean }>();
  // Choix enregistrés depuis le chargement de la page.
  const [saved, setSaved] = useState<Record<string, string>>({});

  async function change(date: string, value: string) {
    setBusy(date);
    setStatus(undefined);
    try {
      await (value ? api.admin.schedule(date, Number(value)) : api.admin.unschedule(date));
      setSaved((s) => ({ ...s, [date]: value }));
      setStatus({ date, text: 'Enregistré.', failed: false });
      router.refresh();
    } catch (e) {
      setStatus({ date, text: e instanceof ApiError ? e.message : 'Une erreur est survenue.', failed: true });
    }
    setBusy('');
  }

  return (
    <ul className="rows">
      {days.map(({ date, locked, content }) => {
        const draft = content && !content.reviewed;
        return (
          <li key={date} className="row">
            {locked
              ? <span className="row-main"><strong>{formatDay(date)}</strong></span>
              : <label className="row-main" htmlFor={`jour-${date}`}><strong>{formatDay(date)}</strong></label>}
            <div className="field day-choice">
              {locked ? (
                <p className="small">
                  {content ? `${content.reference}, ${content.theme.toLowerCase()}` : 'Choisi à la première visite'} (non modifiable)
                </p>
              ) : (
                <select
                  id={`jour-${date}`} value={saved[date] ?? String(content?.id ?? '')} disabled={busy === date}
                  onChange={(e) => void change(date, e.target.value)}
                >
                  <option value="">Choix automatique</option>
                  {draft && <option value={content.id} disabled>{content.reference} (brouillon)</option>}
                  {contents.map((c) => <option key={c.id} value={c.id}>{c.reference}, {c.theme.toLowerCase()}</option>)}
                </select>
              )}
              {draft && !saved[date] && <p className="hint">Ce contenu est en brouillon : il sera remplacé en production.</p>}
              <p role="status" className={status?.failed ? 'error' : 'hint'}>{status?.date === date ? status.text : ''}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
