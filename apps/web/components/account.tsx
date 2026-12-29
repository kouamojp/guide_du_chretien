'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ApiError } from '@gdc/shared';
import { api } from '@/lib/api';
import { useT } from './lang-provider';

export function Account() {
  const { t } = useT();
  const router = useRouter();
  const [error, setError] = useState('');

  async function run(action: () => Promise<void>) {
    setError('');
    try {
      await action();
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.errors.unknown);
    }
  }

  return (
    <footer className="account">
      <button className="link" onClick={() => run(api.logout)}>{t.signOut}</button>
      <button
        className="link"
        onClick={() => {
          if (window.confirm(`${t.account.confirmTitle} ${t.account.confirmText}`)) void run(api.deleteAccount);
        }}
      >
        {t.account.delete}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
    </footer>
  );
}
