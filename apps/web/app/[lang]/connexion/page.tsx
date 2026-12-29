import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth-form';
import { getT } from '@/lib/i18n';

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getT()).t.signIn };
}

export default function Page() {
  return <AuthForm mode="login" />;
}
