import Form from 'next/form';

export function BibleSearchForm({ query = '' }: { query?: string }) {
  return (
    <Form action="/bible/recherche" className="search" role="search">
      <div className="field">
        <label htmlFor="q">Chercher un mot ou un passage</label>
        <div className="search-line">
          <input key={query} id="q" name="q" type="search" defaultValue={query} maxLength={100} required placeholder="berger, ou Jean 3:16" />
          <button className="button">Chercher</button>
        </div>
      </div>
    </Form>
  );
}
