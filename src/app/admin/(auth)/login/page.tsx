import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { IconLock } from '@/components/ui/icons';
import { LoginForm } from './LoginForm';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ info?: string }> }) {
  const session = await getSession();
  if (session && !session.mfaPending) redirect('/admin');
  const { info } = await searchParams;
  const hasUsers = (await db.user.count()) > 0;
  return (
    <>
      <span className="grid h-12 w-12 place-items-center bg-ink-950 text-gold-400">
        <IconLock width={24} height={24} />
      </span>
      <h1 className="mt-5 font-display text-3xl font-bold tracking-tight">Willkommen zurück</h1>
      <p className="mt-1.5 text-[0.95rem] text-ink-600">Melden Sie sich im Administrationsbereich von Öl-Kontor an.</p>
      {info === 'passwort' && (
        <p role="status" className="mt-5 border-l-4 border-gold-500 bg-gold-50 p-3 text-sm font-semibold">
          Ihr Passwort wurde geändert. Bitte melden Sie sich neu an.
        </p>
      )}
      {!hasUsers && (
        <p role="alert" className="mt-5 border-l-4 border-danger-600 bg-danger-100 p-3 text-sm text-danger-600">
          Es ist noch kein Administrator angelegt. Führen Sie auf dem Server <code className="font-mono">npm run admin:create</code> aus (siehe README).
        </p>
      )}
      <div className="mt-7">
        <LoginForm />
      </div>
      <div className="mt-6 flex items-center justify-between gap-4 border-t border-ink-100 pt-5 text-sm">
        <Link href="/admin/passwort-vergessen" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-700">
          Passwort vergessen?
        </Link>
        <Link href="/" className="text-ink-600 hover:text-ink-950">
          ← Zur Website
        </Link>
      </div>
    </>
  );
}
