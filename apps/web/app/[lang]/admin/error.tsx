'use client';

export default function AdminError() {
  return (
    <>
      <h1 className="admin-title">La page n’a pas pu s’afficher</h1>
      <p className="intro">Le service ne répond pas. Réessayez dans un instant.</p>
      <button className="button" onClick={() => window.location.reload()}>Réessayer</button>
    </>
  );
}
