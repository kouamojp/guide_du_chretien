import Form from 'next/form';
import { themes } from '@gdc/shared';

export function ThemeFilter({ state, theme = '' }: { state?: string; theme?: string }) {
  return (
    <Form action="/admin" className="theme-filter">
      {state && <input type="hidden" name="etat" value={state} />}
      <div className="field">
        <label htmlFor="theme">Thème</label>
        <select key={theme} id="theme" name="theme" defaultValue={theme}>
          <option value="">Tous les thèmes</option>
          {themes.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>
      <button className="button quiet">Filtrer</button>
    </Form>
  );
}
