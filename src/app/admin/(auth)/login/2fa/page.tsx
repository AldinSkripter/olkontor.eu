import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { TwoFactorForm } from './TwoFactorForm';

export default async function TwoFactorPage() {
  const session = await getSession();
  if (!session) redirect('/admin/login');
  if (!session.mfaPending) redirect('/admin');
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Zwei-Faktor-Code</h1>
      <p className="mt-1 text-sm text-ink-600">Geben Sie den 6-stelligen Code Ihrer Authenticator-App ein oder einen Wiederherstellungscode.</p>
      <div className="mt-6">
        <TwoFactorForm />
      </div>
    </>
  );
}
