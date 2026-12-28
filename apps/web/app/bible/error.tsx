'use client';

export default function BibleError() {
  return (
    <>
      <h1 className="admin-title">La Bible n’a pas pu s’afficher</h1>
      <p className="intro">Le service ne répond pas. Réessayez dans un instant.</p>
      <button className="button" onClick={() => window.location.reload()}>Réessayer</button>
    </>
  );
}
