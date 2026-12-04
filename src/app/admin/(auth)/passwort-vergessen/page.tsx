import Link from 'next/link';
import { ForgotForm } from './ForgotForm';

export default function ForgotPage() {
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Passwort vergessen</h1>
      <p className="mt-1 text-sm text-ink-600">Wir senden Ihnen einen Link zum Zurücksetzen an die hinterlegte E-Mail-Adresse.</p>
      <div className="mt-6">
        <ForgotForm />
      </div>
      <p className="mt-6 text-sm">
        <Link href="/admin/login" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
          Zurück zur Anmeldung
        </Link>
      </p>
    </>
  );
}
