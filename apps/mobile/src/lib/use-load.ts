import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@gdc/shared';
import { useLang } from './lang';

/** Charge une donnée et la recharge quand `load` change. Une réponse dépassée est ignorée. */
export function useLoad<T>(load: () => Promise<T>) {
  const { t } = useLang();
  const [state, setState] = useState<{ data?: T; error?: string }>({});
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    setState({});
    load().then(
      (data) => current && setState({ data }),
      (e: unknown) => current && setState({ error: e instanceof ApiError ? e.message : t.errors.unknown }),
    );
    return () => {
      current = false;
    };
  }, [load, attempt, t]);
  return { ...state, retry: useCallback(() => setAttempt((n) => n + 1), []) };
}
