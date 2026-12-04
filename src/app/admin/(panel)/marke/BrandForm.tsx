'use client';

import { useState } from 'react';
import { AdminForm, SubmitButton } from '@/components/admin/AdminForm';
import { MediaPicker, type MediaPreview } from '@/components/admin/cms/MediaPicker';
import { saveBrandAction } from './actions';

type Field = { value: string; preview?: MediaPreview };

export function BrandForm({
  initial,
  siteHost,
  siteTitle,
  siteDescription,
}: {
  initial: { logo: Field; logoDark: Field; favicon: Field; ogImage: Field };
  siteHost: string;
  siteTitle: string;
  siteDescription: string;
}) {
  const [favicon, setFavicon] = useState(initial.favicon);
  const [og, setOg] = useState(initial.ogImage);
  const [logo, setLogo] = useState(initial.logo);
  const [logoDark, setLogoDark] = useState(initial.logoDark);

  return (
    <AdminForm action={saveBrandAction} className="space-y-8">
      <div className="grid gap-8 xl:grid-cols-2">
        {/* FAVICON */}
        <section className="a-card a-card-pad space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold">Favicon</h2>
            <p className="mt-1 text-sm text-ink-600">
              Das kleine Symbol im Browser-Tab, in Lesezeichen und auf dem Smartphone-Startbildschirm. Standard ist das Öl-Kontor-Symbol (Ö mit Tropfen) auf Anthrazit. Eigenes Bild:
              quadratisch, mindestens 512 × 512 Pixel (PNG).
            </p>
          </div>
          <MediaPicker label="Eigenes Favicon (optional)" name="favicon" value={favicon.value} preview={favicon.preview} onChange={(v, p) => setFavicon({ value: v, preview: p })} />
          <div>
            <p className="a-label">So sieht es aus</p>
            <div className="flex flex-wrap items-end gap-6 border border-ink-200 bg-ivory-100 p-4">
              <div className="text-center">
                <div className="mb-1 flex h-9 w-56 items-center gap-2 rounded-t-md border border-b-0 border-ink-300 bg-white px-3 text-xs">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={favicon.preview?.url ?? '/brand/favicon-32.png'} alt="" width={16} height={16} className="h-4 w-4 object-contain" />
                  <span className="truncate">{siteTitle}</span>
                </div>
                <p className="text-[0.7rem] text-ink-600">Browser-Tab</p>
              </div>
              <div className="text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={favicon.preview?.url ?? '/brand/apple-touch-icon.png'} alt="" width={60} height={60} className="mx-auto h-[60px] w-[60px] rounded-[14px] border border-ink-200 object-cover" />
                <p className="mt-1 text-[0.7rem] text-ink-600">Startbildschirm</p>
              </div>
            </div>
          </div>
        </section>

        {/* OPEN GRAPH */}
        <section className="a-card a-card-pad space-y-4">
          <div>
            <h2 className="font-display text-lg font-bold">Open-Graph-Bild (Social Sharing)</h2>
            <p className="mt-1 text-sm text-ink-600">
              Vorschaubild, wenn Ihre Website in WhatsApp, Facebook, LinkedIn, Google oder per Messenger geteilt wird. Standard: Öl-Kontor-Logo auf Anthrazit. Empfohlen: 1200 × 630 Pixel
              (Seitenverhältnis 1,91 : 1). Für einzelne Seiten können Sie unter „SEO“ ein eigenes Bild festlegen.
            </p>
          </div>
          <MediaPicker label="Eigenes Standard-Bild (optional)" name="ogImage" value={og.value} preview={og.preview} onChange={(v, p) => setOg({ value: v, preview: p })} />
          <div>
            <p className="a-label">Vorschau beim Teilen</p>
            <div className="max-w-md overflow-hidden border border-ink-300 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={og.preview?.url ?? '/brand/og-image.png'} alt="Vorschau des Open-Graph-Bildes" className="aspect-[1200/630] w-full object-cover" />
              <div className="border-t border-ink-200 bg-ivory-100 px-3 py-2.5">
                <p className="text-[0.7rem] uppercase tracking-wide text-ink-600">{siteHost}</p>
                <p className="truncate text-sm font-bold">{siteTitle}</p>
                <p className="line-clamp-2 text-xs text-ink-600">{siteDescription}</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* LOGOS */}
      <section className="a-card a-card-pad space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold">Logo auf der Website</h2>
          <p className="mt-1 text-sm text-ink-600">
            Leer lassen, um das mitgelieferte Öl-Kontor-Logo zu verwenden. Eigene Logos: PNG mit transparentem Hintergrund, mindestens 800 Pixel breit.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <MediaPicker label="Logo für hellen Hintergrund" name="logo" value={logo.value} preview={logo.preview} onChange={(v, p) => setLogo({ value: v, preview: p })} />
            <div className="mt-3 bg-ivory-100 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo.preview?.url ?? '/brand/logo-horizontal.svg'} alt="" className="h-12 w-auto" />
            </div>
          </div>
          <div>
            <MediaPicker label="Logo für dunklen Hintergrund (Header, Footer)" name="logoDark" value={logoDark.value} preview={logoDark.preview} onChange={(v, p) => setLogoDark({ value: v, preview: p })} />
            <div className="mt-3 bg-ink-950 p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoDark.preview?.url ?? '/brand/logo-horizontal-dark.svg'} alt="" className="h-12 w-auto" />
            </div>
          </div>
        </div>
      </section>

      <div className="flex items-center gap-4">
        <SubmitButton className="btn btn-primary">Speichern und veröffentlichen</SubmitButton>
      </div>
    </AdminForm>
  );
}
