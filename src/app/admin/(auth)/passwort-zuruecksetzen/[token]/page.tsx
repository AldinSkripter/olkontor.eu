import Link from 'next/link';
import { db } from '@/lib/db';
import { sha256 } from '@/lib/crypto';
import { ResetForm } from './ResetForm';

export default async function ResetPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const row = await db.passwordResetToken.findUnique({ where: { tokenHash: sha256(token) } });
  const valid = !!row && !row.usedAt && row.expiresAt > new Date();
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Neues Passwort festlegen</h1>
      {valid ? (
        <div className="mt-6">
          <ResetForm token={token} />
        </div>
      ) : (
        <>
          <p role="alert" className="mt-5 border-l-4 border-danger-600 bg-danger-100 p-3 text-sm text-danger-600">
            Der Link ist ungültig oder abgelaufen.
          </p>
          <p className="mt-6 text-sm">
            <Link href="/admin/passwort-vergessen" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
              Neuen Link anfordern
            </Link>
          </p>
        </>
      )}
    </>
  );
}
