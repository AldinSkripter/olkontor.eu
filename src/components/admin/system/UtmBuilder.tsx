'use client';

import { useMemo, useState } from 'react';

/** Baut UTM-Links für Google Ads (Anzeigen-URL-Parameter). Läuft komplett im Browser. */
export function UtmBuilder({ baseUrl }: { baseUrl: string }) {
  const [base, setBase] = useState(baseUrl);
  const [source, setSource] = useState('google');
  const [medium, setMedium] = useState('cpc');
  const [campaign, setCampaign] = useState('');
  const [term, setTerm] = useState('');
  const [content, setContent] = useState('');
  const [copied, setCopied] = useState(false);

  const { url, error } = useMemo(() => {
    try {
      const u = new URL(base);
      if (!/^https?:$/.test(u.protocol)) return { url: '', error: 'Bitte eine vollständige Adresse (https://…) eingeben.' };
      const set = (k: string, v: string) => v.trim() && u.searchParams.set(k, v.trim().toLowerCase().replace(/\s+/g, '_'));
      set('utm_source', source);
      set('utm_medium', medium);
      set('utm_campaign', campaign);
      set('utm_term', term);
      set('utm_content', content);
      return { url: u.toString(), error: '' };
    } catch {
      return { url: '', error: 'Bitte eine vollständige Adresse (https://…) eingeben.' };
    }
  }, [base, source, medium, campaign, term, content]);

  async function copy() {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* Zwischenablage nicht verfügbar – Text ist markierbar */
    }
  }

  const input = (id: string, label: string, value: string, set: (v: string) => void, hint?: string) => (
    <div>
      <label htmlFor={id} className="a-label">{label}</label>
      <input id={id} className="a-input" value={value} onChange={(e) => set(e.target.value)} maxLength={150} />
      {hint && <p className="mt-1 text-xs text-ink-600">{hint}</p>}
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2">{input('utm-base', 'Ziel-URL', base, setBase, 'Die Landingpage für Ihre Anzeigen.')}</div>
        {input('utm-source', 'Quelle (utm_source)', source, setSource)}
        {input('utm-medium', 'Medium (utm_medium)', medium, setMedium, '„cpc“ wird als Google Ads erkannt.')}
        {input('utm-campaign', 'Kampagne (utm_campaign)', campaign, setCampaign, 'z. B. altspeiseoel_bw_2026')}
        {input('utm-term', 'Suchbegriff (utm_term, optional)', term, setTerm)}
        {input('utm-content', 'Anzeige (utm_content, optional)', content, setContent)}
      </div>
      <div>
        <p className="a-label">Fertiger Link</p>
        {error ? (
          <p className="text-sm font-bold text-danger-600" role="alert">{error}</p>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <input readOnly value={url} className="a-input font-mono text-xs" aria-label="Fertiger Link" onFocus={(e) => e.currentTarget.select()} />
            <button type="button" onClick={copy} className="btn btn-dark btn-sm shrink-0">{copied ? 'Kopiert ✓' : 'Kopieren'}</button>
          </div>
        )}
      </div>
    </div>
  );
}
