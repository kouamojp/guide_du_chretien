import type { Metadata } from 'next';
import { AuthForm } from '@/components/auth-form';

export const metadata: Metadata = { title: 'Créer mon compte' };

export default function Page() {
  return <AuthForm mode="register" />;
}
