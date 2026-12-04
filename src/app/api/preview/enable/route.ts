import { draftMode } from 'next/headers';
import { NextResponse } from 'next/server';
import { getApiUser } from '@/lib/auth/session';

/** Aktiviert den Vorschau-Modus (Entwürfe sichtbar) – nur für angemeldete Administratoren. */
export async function GET(req: Request) {
  const user = await getApiUser();
  if (!user) return NextResponse.json({ error: 'Nicht angemeldet.' }, { status: 401 });
  (await draftMode()).enable();
  const path = new URL(req.url).searchParams.get('path') ?? '/';
  const safe = path.startsWith('/') && !path.startsWith('//') ? path : '/';
  return NextResponse.redirect(new URL(safe, req.url));
}
