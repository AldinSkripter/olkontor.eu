import { headers } from 'next/headers';
import { requireUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { describeUserAgent, getSecurityStatus, maskIp } from '@/lib/services/security';
import { Badge, Card, Flash, PageHeader } from '@/components/admin/ui';
import { ConfirmButton } from '@/components/admin/ConfirmButton';
import { ChangePasswordForm, CreateUserForm, TotpPanel } from '@/components/admin/system/SecurityForms';
import { revokeOtherSessionsAction, revokeSessionAction, setUserRoleAction, toggleUserActiveAction } from './actions';

export const metadata = { title: 'Sicherheit' };

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ ok?: string; fehler?: string }> }) {
  const me = await requireUser();
  const sp = await searchParams;
  const h = await headers();
  const isAdmin = me.role === 'ADMIN';
  const [meRow, sessions, users, status] = await Promise.all([
    db.user.findUnique({ where: { id: me.id }, select: { totpEnabled: true, recoveryCodes: true } }),
    db.session.findMany({ where: { userId: me.id, mfaPending: false, expiresAt: { gt: new Date() } }, orderBy: { lastSeenAt: 'desc' } }),
    isAdmin ? db.user.findMany({ orderBy: { createdAt: 'asc' }, select: { id: true, name: true, email: true, role: true, active: true, totpEnabled: true, lastLoginAt: true } }) : Promise.resolve([]),
    isAdmin ? getSecurityStatus({ forwardedProto: h.get('x-forwarded-proto'), currentUserTotp: false }) : Promise.resolve([]),
  ]);
  const checks = status.map((c) => (c.id === 'own2fa' ? { ...c, ok: !!meRow?.totpEnabled, detail: meRow?.totpEnabled ? 'Aktiv.' : 'Nicht aktiv – dringend empfohlen.' } : c));

  return (
    <>
      <PageHeader title="Sicherheit" description="Passwort, Zwei-Faktor-Authentifizierung, Sitzungen und Benutzer." />
      <Flash ok={sp.ok} error={sp.fehler} />

      {isAdmin && (
        <Card title="Sicherheitsstatus" className="mb-6">
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {checks.map((c) => (
              <li key={c.id} className="flex gap-3 text-sm">
                <span aria-hidden="true" className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold ${c.ok ? 'bg-gold-500' : 'bg-danger-600 text-white'}`}>{c.ok ? '✓' : '!'}</span>
                <span><strong>{c.label}</strong> <span className="sr-only">{c.ok ? '(in Ordnung)' : '(Handlungsbedarf)'}</span><br /><span className="text-ink-600">{c.detail}</span></span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Passwort ändern"><ChangePasswordForm /></Card>
        <Card title="Zwei-Faktor-Authentifizierung (2FA)"><TotpPanel enabled={!!meRow?.totpEnabled} recoveryLeft={meRow?.recoveryCodes.length ?? 0} /></Card>
      </div>

      <section id="sitzungen" className="mt-6">
        <Card
          title="Aktive Sitzungen"
          pad={false}
          actions={sessions.length > 1 ? (
            <ConfirmButton action={revokeOtherSessionsAction} title="Alle anderen Sitzungen beenden?" text="Auf allen anderen Geräten müssen Sie sich neu anmelden." confirmLabel="Beenden">Alle anderen beenden</ConfirmButton>
          ) : undefined}
        >
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead><tr><th>Gerät</th><th>IP (gekürzt)</th><th>Angemeldet</th><th>Letzte Aktivität</th><th /></tr></thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td>{describeUserAgent(s.userAgent)} {s.id === me.sessionId && <Badge tone="gold">Diese Sitzung</Badge>}</td>
                    <td className="num-tabular">{maskIp(s.ip)}</td>
                    <td className="whitespace-nowrap">{s.createdAt.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</td>
                    <td className="whitespace-nowrap">{s.lastSeenAt.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })}</td>
                    <td className="text-right">
                      {s.id !== me.sessionId && (
                        <ConfirmButton action={revokeSessionAction} hidden={{ id: s.id }} title="Sitzung beenden?" confirmLabel="Beenden">Beenden</ConfirmButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {isAdmin && (
        <section id="benutzer" className="mt-6 space-y-6">
          <Card title="Benutzer" pad={false}>
            <div className="overflow-x-auto">
              <table className="a-table">
                <thead><tr><th>Name</th><th>Rolle</th><th>2FA</th><th>Letzte Anmeldung</th><th>Status</th><th /></tr></thead>
                <tbody>
                  {users.map((u) => {
                    const self = u.id === me.id;
                    return (
                      <tr key={u.id}>
                        <td><strong>{u.name}</strong><br /><span className="text-xs text-ink-600">{u.email}</span></td>
                        <td>
                          {self ? <Badge tone="dark">{u.role === 'ADMIN' ? 'Administrator' : 'Redakteur'}</Badge> : (
                            <form action={setUserRoleAction} className="flex items-center gap-2">
                              <input type="hidden" name="id" value={u.id} />
                              <label className="sr-only" htmlFor={`role-${u.id}`}>Rolle von {u.name}</label>
                              <select id={`role-${u.id}`} name="role" defaultValue={u.role} className="a-input !min-h-9 !w-auto !py-1">
                                <option value="ADMIN">Administrator</option>
                                <option value="EDITOR">Redakteur</option>
                              </select>
                              <button type="submit" className="btn btn-outline btn-sm">Ändern</button>
                            </form>
                          )}
                        </td>
                        <td>{u.totpEnabled ? <Badge tone="gold">Aktiv</Badge> : <Badge>Aus</Badge>}</td>
                        <td className="whitespace-nowrap">{u.lastLoginAt?.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) ?? '–'}</td>
                        <td>{u.active ? <Badge tone="gold">Aktiv</Badge> : <Badge tone="red">Deaktiviert</Badge>}</td>
                        <td className="text-right">
                          {!self && (
                            <ConfirmButton action={toggleUserActiveAction} hidden={{ id: u.id }} title={u.active ? 'Benutzer deaktivieren?' : 'Benutzer aktivieren?'} text={u.active ? 'Der Benutzer wird sofort abgemeldet und kann sich nicht mehr anmelden.' : undefined} confirmLabel={u.active ? 'Deaktivieren' : 'Aktivieren'} danger={u.active}>
                              {u.active ? 'Deaktivieren' : 'Aktivieren'}
                            </ConfirmButton>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
          <Card title="Neuen Benutzer einladen">
            <p className="mb-4 text-sm text-ink-600">Der Benutzer erhält einen Link, über den er sein Passwort selbst festlegt. Es werden keine Passwörter im Klartext versendet. Administratoren haben vollen Zugriff, Redakteure nur auf Betrieb und Inhalte.</p>
            <CreateUserForm />
          </Card>
        </section>
      )}
    </>
  );
}
