import Link from 'next/link';
import { Logo } from '@/components/brand/Logo';
import { getContent } from '@/lib/content';
import { getCompany } from '@/lib/settings';
import { resolveMediaUrl } from '@/lib/media-url';
import { IconPhone } from '@/components/ui/icons';
import { MobileMenu, NavLinks } from './HeaderClient';
import { PhoneLink } from './PhoneLink';

export async function SiteHeader() {
  const [nav, notice, brand, company] = await Promise.all([
    getContent('global.nav'),
    getContent('global.notice'),
    getContent('global.brand'),
    getCompany(),
  ]);
  const logoSrc = await resolveMediaUrl(brand.logoDark || brand.logo, 640);
  const items = nav.items as { label: string; href: string }[];
  const navigation = items.some((item) => item.href === '/fahrzeughandel')
    ? items
    : [...items, { label: 'Fahrzeughandel', href: '/fahrzeughandel' }];
  const hasNotice = !!notice.text.trim();
  return (
    <div
      className="on-dark sticky top-0 z-50"
      style={{ ['--header-h' as string]: hasNotice ? 'calc(var(--header-base) + 2.25rem)' : 'var(--header-base)' }}
    >
      {hasNotice && (
        <div className="flex h-9 items-center justify-center bg-gold-500 px-4 text-center text-[0.85rem] font-semibold text-ink-950">
          {notice.link ? (
            <Link href={notice.link} className="underline underline-offset-4">
              {notice.text}
            </Link>
          ) : (
            notice.text
          )}
        </div>
      )}
      <header className="border-b border-white/10 bg-ink-950 text-ivory-100">
        <div className="container-site flex h-16 items-center justify-between gap-4 xl:h-[4.5rem] 2xl:max-w-[1440px]">
          <Link href="/" aria-label="Öl-Kontor – zur Startseite" className="shrink-0">
            <Logo variant="horizontal" tone="dark" height={44} fluid className="h-10 w-auto sm:h-11 xl:h-[3.2rem]" src={logoSrc} priority />
          </Link>
          <NavLinks items={navigation} />
          <div className="hidden shrink-0 items-center gap-3 xl:flex">
            <PhoneLink href={company.phoneHref} source="header" className="hidden items-center gap-2 whitespace-nowrap text-[0.95rem] font-semibold text-ivory-100 hover:text-gold-300 2xl:flex">
              <IconPhone width={18} height={18} />
              {company.phone}
            </PhoneLink>
            <Link href="/angebot-anfordern" className="btn btn-primary btn-sm">
              {nav.ctaLabel}
            </Link>
          </div>
          <div className="flex items-center gap-2 xl:hidden">
            <MobileMenu items={navigation} ctaLabel={nav.ctaLabel} phone={company.phone} phoneHref={company.phoneHref} />
          </div>
        </div>
      </header>
    </div>
  );
}
