import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { getContent } from '@/lib/content';
import { getConfirmedAreas } from '@/lib/data/public';
import { getCompany } from '@/lib/settings';
import { resolveMediaUrl } from '@/lib/media-url';
import { IconMail, IconPhone, IconPin } from '@/components/ui/icons';
import { PhoneLink } from './PhoneLink';
import { ConsentSettingsLink } from '@/components/consent/ConsentSettingsLink';

export async function SiteFooter() {
  const [footer, brand, company, areas] = await Promise.all([
    getContent('global.footer'),
    getContent('global.brand'),
    getCompany(),
    getConfirmedAreas(),
  ]);
  const logoSrc = await resolveMediaUrl(brand.logoDark || brand.logo, 640);
  const year = new Date().getFullYear();
  const cityLine = [company.postalCode, company.city].filter(Boolean).join(' ');

  return (
    <footer className="on-dark bg-ink-950 pb-32 text-ivory-100 md:pb-0">
      <div className="h-1 bg-gold-500" aria-hidden="true" />
      <div className="container-site grid gap-12 py-14 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-4">
          <Link href="/" aria-label="Öl-Kontor – zur Startseite">
            <Logo variant="primary" tone="dark" height={72} fluid className="h-16 w-auto sm:h-[4.5rem]" src={logoSrc} />
          </Link>
          <p className="mt-6 max-w-sm text-[0.95rem] leading-relaxed text-ink-300">{footer.description}</p>
          <address className="mt-6 space-y-2.5 text-[0.95rem] not-italic">
            <p className="flex items-start gap-3">
              <IconPin width={20} height={20} className="mt-0.5 shrink-0 text-gold-500" />
              <span>
                {company.name}
                <br />
                {company.street}
                <br />
                {cityLine}
                <br />
                {company.country}
              </span>
            </p>
            <p className="flex items-center gap-3">
              <IconPhone width={20} height={20} className="shrink-0 text-gold-500" />
              <PhoneLink href={company.phoneHref} source="footer" className="font-semibold hover:text-gold-300">
                {company.phone}
              </PhoneLink>
            </p>
            {company.email && (
              <p className="flex items-center gap-3">
                <IconMail width={20} height={20} className="shrink-0 text-gold-500" />
                <a href={`mailto:${company.email}`} className="font-semibold hover:text-gold-300">
                  {company.email}
                </a>
              </p>
            )}
          </address>
        </div>

        <nav aria-label="Leistungen" className="lg:col-span-2 lg:col-start-6">
          <h2 className="font-sans text-xs font-bold uppercase tracking-[0.16em] text-gold-300">Leistungen</h2>
          <ul className="mt-5 space-y-3 text-[0.95rem]">
            {(footer.serviceLinks as { label: string; href: string }[]).map((l) => (
              <li key={l.href + l.label}>
                <Link href={l.href} className="text-ink-200 hover:text-gold-300">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Unternehmen" className="lg:col-span-2">
          <h2 className="font-sans text-xs font-bold uppercase tracking-[0.16em] text-gold-300">Unternehmen</h2>
          <ul className="mt-5 space-y-3 text-[0.95rem]">
            {(footer.companyLinks as { label: string; href: string }[]).map((l) => (
              <li key={l.href + l.label}>
                <Link href={l.href} className="text-ink-200 hover:text-gold-300">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Einsatzgebiete" className="lg:col-span-3">
          <h2 className="font-sans text-xs font-bold uppercase tracking-[0.16em] text-gold-300">Einsatzgebiete</h2>
          <ul className="mt-5 space-y-3 text-[0.95rem]">
            {areas.map((a) => (
              <li key={a.id}>
                {a.landingEnabled ? (
                  <Link href={`/einsatzgebiet/${a.slug}`} className="text-ink-200 hover:text-gold-300">
                    {a.name}
                  </Link>
                ) : (
                  <span className="text-ink-200">{a.name}</span>
                )}
              </li>
            ))}
            <li>
              <Link href="/einsatzgebiet" className="link-arrow !text-[0.9rem]">
                Alle Einsatzgebiete
              </Link>
            </li>
          </ul>
        </nav>
      </div>

      <div className="border-t border-white/10">
        <div className="container-site flex flex-col gap-3 py-6 text-sm text-ink-400 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <p>
              © {year} {company.name}
              {company.tagline ? ` · ${company.tagline}` : ''}
            </p>
            <p>
              Website erstellt von{' '}
              <a href="https://jdaxis.de" target="_blank" rel="noopener" className="font-semibold text-ink-200 underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-gold-300">
                JDAxis
              </a>
            </p>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li>
              <Link href="/impressum" className="hover:text-gold-300">
                Impressum
              </Link>
            </li>
            <li>
              <Link href="/datenschutz" className="hover:text-gold-300">
                Datenschutz
              </Link>
            </li>
            <li>
              <ConsentSettingsLink className="hover:text-gold-300" />
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
