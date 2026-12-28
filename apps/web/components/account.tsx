'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError } from '@gdc/shared';
import { api } from '@/lib/api';

export function Account() {
  const router = useRouter();
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>) {
    setError('');
    try {
      await action();
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Une erreur est survenue.');
    }
  }

  return (
    <footer className="account">
      <button className="link" onClick={() => run(api.logout)}>Se déconnecter</button>
      <button
        className="link"
        onClick={() => {
          if (window.confirm('Supprimer votre compte et vos données ? Cette action est définitive.')) void run(api.deleteAccount);
        }}
      >
        Supprimer mon compte
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </footer>
  );
}
