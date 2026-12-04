import { NextResponse, type NextRequest } from 'next/server';
import { getCspFlags, getRedirects, isMaintenanceOn } from '@/lib/proxy-config';

const isProd = process.env.NODE_ENV === 'production';

function buildCsp(nonce: string, flags: { marketing: boolean; maps: boolean }) {
  const google = flags.marketing
    ? {
        script: 'https://www.googletagmanager.com https://www.google-analytics.com',
        connect: 'https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://googleads.g.doubleclick.net https://www.google.com https://www.google.de',
        img: 'https://www.google-analytics.com https://www.googletagmanager.com https://googleads.g.doubleclick.net https://www.google.com https://www.google.de',
      }
    : { script: '', connect: '', img: '' };
  const directives = [
    `default-src 'self'`,
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${isProd ? '' : `'unsafe-eval'`} ${google.script}`.trim(),
    `style-src 'self' 'unsafe-inline'`,
    `img-src 'self' data: blob: ${google.img}`.trim(),
    `font-src 'self'`,
    `connect-src 'self' ${google.connect}`.trim(),
    `frame-src ${flags.maps ? 'https://www.google.com https://maps.google.com' : `'none'`}`,
    `frame-ancestors 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `object-src 'none'`,
  ];
  if (isProd) directives.push('upgrade-insecure-requests');
  return directives.join('; ');
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // 301/302-Weiterleitungen aus dem Admin (nur öffentliche Pfade)
  if (!pathname.startsWith('/admin') && !pathname.startsWith('/api')) {
    const key = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
    const hit = (await getRedirects()).get(key);
    if (hit) {
      const url = hit.to.startsWith('http') ? new URL(hit.to) : new URL(hit.to, req.url);
      return NextResponse.redirect(url, hit.code === 302 ? 302 : 301);
    }
  }

  // Wartungsmodus: Besucher sehen die Wartungsseite (HTTP 503). Ausgenommen: Admin, API, Rechtstexte, statische Dateien
  // sowie angemeldete Administratoren (erkennbar am Sitzungs-Cookie) – diese sehen die echte Website mit Hinweisleiste.
  let maintenance = false;
  const exempt = /^\/(admin|api|wartung|impressum|datenschutz|media|brand|_next)(\/|$)/.test(pathname) || pathname === '/robots.txt' || pathname === '/manifest.webmanifest';
  if (!exempt && (await isMaintenanceOn())) {
    const hasSession = req.cookies.has('__Host-ok_session') || req.cookies.has('ok_session');
    maintenance = !hasSession;
  }

  const nonce = btoa(crypto.randomUUID());
  const flags = await getCspFlags();
  const csp = buildCsp(nonce, flags);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-nonce', nonce);
  requestHeaders.set('Content-Security-Policy', csp);

  const res = maintenance
    ? NextResponse.rewrite(new URL('/wartung', req.url), { request: { headers: requestHeaders }, status: 503 })
    : NextResponse.next({ request: { headers: requestHeaders } });
  if (maintenance) {
    res.headers.set('Retry-After', '1800');
    res.headers.set('Cache-Control', 'no-store');
    res.headers.set('X-Robots-Tag', 'noindex');
  }
  res.headers.set('Content-Security-Policy', csp);
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  res.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  if (isProd) res.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  if (pathname.startsWith('/admin') || pathname.startsWith('/api')) {
    res.headers.set('X-Robots-Tag', 'noindex, nofollow');
    res.headers.set('Cache-Control', 'no-store');
  }
  return res;
}

export const config = {
  matcher: [{ source: '/((?!_next/static|_next/image|favicon.ico|brand/|media/).*)' }],
};
