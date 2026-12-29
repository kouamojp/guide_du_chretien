import Form from 'next/form';
import { getT } from '@/lib/i18n';
import { localPath } from '@/lib/paths';

export async function BibleSearchForm({ query = '' }: { query?: string }) {
  const { lang, t } = await getT();
  return (
    <Form action={localPath('/bible/recherche', lang)} className="search" role="search">
      <div className="field">
        <label htmlFor="q">{t.search.label}</label>
        <div className="search-line">
          <input key={query} id="q" name="q" type="search" defaultValue={query} maxLength={100} required placeholder={t.search.placeholder} />
          <button className="button">{t.search.submit}</button>
        </div>
      </div>
    </Form>
  );
}
