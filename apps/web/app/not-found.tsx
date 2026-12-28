import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page introuvable' };

export default function NotFound() {
  return (
    <main className="page">
      <div className="hero">
        <h1>Cette page n’existe pas</h1>
        <p className="intro">L’adresse est peut-être incomplète, ou la page a été déplacée.</p>
        <Link className="button" href="/">Revenir à l’accueil</Link>
      </div>
    </main>
  );
}
