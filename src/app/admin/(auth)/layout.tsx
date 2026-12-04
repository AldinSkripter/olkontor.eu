import { Logo } from '@/components/brand/Logo';
import { HeroArt, RingsArt } from '@/components/site/HeroArt';
import { IconInbox, IconShield, IconTruckless, IconUsers } from '@/components/ui/icons';

const FEATURES = [
  { icon: IconInbox, title: 'Anfragen', text: 'Neue Angebotsanfragen von Betrieben auf einen Blick.' },
  { icon: IconUsers, title: 'Kunden', text: 'Ihr CRM mit Verlauf, Notizen und Kontakten.' },
  { icon: IconTruckless, title: 'Abholungen', text: 'Termine planen, Angebote als PDF senden.' },
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      {/* Markenfläche (ab Desktop) */}
      <aside className="on-dark relative hidden overflow-hidden bg-ink-950 text-ivory-100 lg:block">
        <div className="h-1 bg-gold-500" aria-hidden="true" />
        <RingsArt className="pointer-events-none absolute -left-48 -top-48 h-[44rem] w-[44rem] text-gold-500/[0.07]" />
        <div className="relative z-10 flex min-h-[calc(100vh-4px)] flex-col px-12 py-10 xl:px-16">
          <div>
            <Logo variant="horizontal" tone="dark" height={52} fluid className="h-12 w-auto" priority />
          </div>

          {/* Bühne: Illustration mittig, mit Eckmarken */}
          <div className="relative mx-auto my-auto w-full max-w-[30rem] py-6">
            <span aria-hidden="true" className="absolute left-0 top-2 h-6 w-6 border-l-2 border-t-2 border-gold-500/70" />
            <span aria-hidden="true" className="absolute right-0 top-2 h-6 w-6 border-r-2 border-t-2 border-gold-500/70" />
            <span aria-hidden="true" className="absolute bottom-2 left-0 h-6 w-6 border-b-2 border-l-2 border-gold-500/70" />
            <span aria-hidden="true" className="absolute bottom-2 right-0 h-6 w-6 border-b-2 border-r-2 border-gold-500/70" />
            <HeroArt className="mx-auto h-auto max-h-[27rem] w-full" />
          </div>

          <div>
            <p className="eyebrow">Administrationsbereich</p>
            <h2 className="mt-3 max-w-lg text-3xl leading-[1.1] xl:text-4xl">
              Ihr Geschäft, <span className="text-gold-400">übersichtlich</span> geführt.
            </h2>
            <ul className="mt-7 grid grid-cols-3 gap-5 border-t border-white/10 pt-6">
              {FEATURES.map((f) => (
                <li key={f.title}>
                  <span className="grid h-9 w-9 place-items-center border border-gold-500/40 text-gold-400">
                    <f.icon width={18} height={18} />
                  </span>
                  <span className="mt-3 block font-display text-[1.05rem] font-bold leading-tight">{f.title}</span>
                  <span className="mt-1 block text-[0.85rem] leading-snug text-ink-300">{f.text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      {/* Formularfläche */}
      <div className="flex min-h-screen flex-col bg-ivory-100">
        <div className="on-dark flex items-center justify-between bg-ink-950 px-5 py-4 lg:hidden">
          <Logo variant="horizontal" tone="dark" height={40} fluid className="h-9 w-auto" />
          <span className="flex items-center gap-1.5 text-xs font-semibold text-gold-300">
            <IconShield width={16} height={16} /> Geschützter Bereich
          </span>
        </div>
        <main className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center px-5 py-10 sm:py-14">
          <div className="border border-ink-200 border-t-4 border-t-gold-500 bg-white p-7 shadow-pop sm:p-9">{children}</div>
          <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-ink-600">
            <IconShield width={15} height={15} className="text-gold-700" />
            Verschlüsselte Verbindung · Zugriffe werden protokolliert
          </p>
        </main>
      </div>
    </div>
  );
}
