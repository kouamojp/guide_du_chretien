'use client';

export default function FavoritesError() {
  return (
    <>
      <h1 className="admin-title">Vos favoris n’ont pas pu s’afficher</h1>
      <p className="intro">Le service ne répond pas. Réessayez dans un instant.</p>
      <button className="button" onClick={() => window.location.reload()}>Réessayer</button>
    </>
  );
}
