import Link from 'next/link';
import { FinalCta, offerCtaLabel } from '@/components/site/sections';
import { JsonLd } from '@/components/site/JsonLd';
import { PhoneLink } from '@/components/site/PhoneLink';
import { IconArrow, IconPhone } from '@/components/ui/icons';
import { getContent } from '@/lib/content';
import { getCompany, type Company } from '@/lib/settings';
import { breadcrumbLd, getBaseUrl } from '@/lib/seo';

export type Crumb = { name: string; path: string };

/** Brotkrumen für helle oder dunkle Seitenköpfe */
export function Crumbs({ crumbs, tone = 'dark' }: { crumbs: Crumb[]; tone?: 'dark' | 'light' }) {
  const dark = tone === 'dark';
  return (
    <nav aria-label="Brotkrumen" className={`text-sm ${dark ? 'text-ink-300' : 'text-ink-900'}`}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {crumbs.map((c, i) => (
          <li key={c.path} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {i === crumbs.length - 1 ? (
              <span aria-current="page" className={dark ? 'text-ivory-100' : 'font-semibold text-ink-950'}>
                {c.name}
              </span>
            ) : (
              <Link href={c.path} className={dark ? 'hover:text-gold-300' : 'underline decoration-gold-500 decoration-2 underline-offset-4 hover:text-ink-950'}>
                {c.name}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Primär-/Sekundär-Aktion für Köpfe in Gold („gold“), Hell („light“) oder Dunkel („dark“) */
export function CtaPair({ company, tone = 'dark' }: { company: Company; tone?: 'dark' | 'light' | 'gold' }) {
  const primary = tone === 'gold' ? 'btn btn-dark' : 'btn btn-primary';
  const secondary = tone === 'gold' ? 'btn border-ink-950 text-ink-950 hover:bg-ink-950 hover:text-ivory-50' : 'btn btn-outline';
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
      <Link href="/angebot-anfordern" className={primary}>
        {offerCtaLabel(company)}
        <IconArrow width={20} height={20} />
      </Link>
      <PhoneLink href={company.phoneHref} source="p2-hero" className={secondary}>
        <IconPhone width={20} height={20} />
        {company.phone}
      </PhoneLink>
    </div>
  );
}

/** Abschluss jeder Seite: Abschluss-CTA und Breadcrumb-JSON-LD */
export async function P2End({ crumbs }: { crumbs: Crumb[] }) {
  const [cta, company, base] = await Promise.all([getContent('global.cta'), getCompany(), getBaseUrl()]);
  return (
    <>
      <FinalCta headline={cta.headline} text={cta.text} button={cta.button} company={company} />
      <JsonLd data={breadcrumbLd(base, crumbs)} />
    </>
  );
}

/** Große Outline-Ziffer (Editorial-Element) */
export function BigNum({ n, dark = false, className = '' }: { n: number; dark?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`num-tabular font-display font-extrabold leading-none text-transparent ${dark ? '[-webkit-text-stroke:1.5px_#f2cc60]' : '[-webkit-text-stroke:1.5px_#191919]'} ${className}`}
    >
      {String(n).padStart(2, '0')}
    </span>
  );
}
