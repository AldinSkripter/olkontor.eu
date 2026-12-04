'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { inquirySchema } from '@/lib/validation/public-forms';
import { flattenZodErrors } from '@/lib/validation/common';
import {
  BUSINESS_TYPES,
  BUSINESS_TYPE_LABEL,
  CONTAINER_LABEL,
  CONTAINER_OPTIONS,
  MONTHLY_VOLUMES,
  MONTHLY_VOLUME_LABEL,
  PICKUP_PREFERENCES,
  PICKUP_PREFERENCE_LABEL,
} from '@/lib/labels';
import { RadioCards, SelectField, Spinner, TextAreaField, TextField } from '@/components/ui/form';
import { IconAlert, IconCheck, IconPhone } from '@/components/ui/icons';

type State = {
  companyName: string;
  businessType: string;
  contactPerson: string;
  phone: string;
  email: string;
  postalCode: string;
  city: string;
  street: string;
  oilType: string;
  monthlyVolume: string;
  hasContainer: string;
  pickupPreference: string;
  message: string;
  privacyAccepted: boolean;
  website: string;
};

const INITIAL: State = {
  companyName: '',
  businessType: '',
  contactPerson: '',
  phone: '',
  email: '',
  postalCode: '',
  city: '',
  street: '',
  oilType: '',
  monthlyVolume: '',
  hasContainer: '',
  pickupPreference: '',
  message: '',
  privacyAccepted: false,
  website: '',
};

function readAttribution() {
  const p = new URLSearchParams(window.location.search);
  let stored: Record<string, string> = {};
  try {
    // Wird nur mit Einwilligung (Statistik) vom Consent-Modul geschrieben
    stored = JSON.parse(sessionStorage.getItem('ok_attr') ?? '{}');
  } catch {
    /* ignorieren */
  }
  const get = (k: string) => p.get(k) ?? stored[k] ?? undefined;
  const clip = (v?: string, n = 100) => (v ? v.slice(0, n) : undefined);
  return {
    utm: {
      source: clip(get('utm_source')),
      medium: clip(get('utm_medium')),
      campaign: clip(get('utm_campaign'), 150),
      term: clip(get('utm_term'), 150),
      content: clip(get('utm_content'), 150),
      gclid: p.has('gclid') || !!stored.gclid || undefined,
    },
    referrer: (document.referrer || stored.referrer || '').slice(0, 300) || undefined,
    landingPath: window.location.pathname,
  };
}

export function QuoteForm({
  oilTypes,
  submitLabel,
  phone,
  phoneHref,
  idPrefix = 'anfrage',
}: {
  oilTypes: string[];
  submitLabel: string;
  phone: string;
  phoneHref: string;
  idPrefix?: string;
}) {
  const [values, setValues] = useState<State>(INITIAL);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [serverError, setServerError] = useState('');
  const [requestNumber, setRequestNumber] = useState('');
  const startedAt = useRef(0);
  const submissionId = useRef('');
  const submitting = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    startedAt.current = Date.now();
    submissionId.current = crypto.randomUUID();
  }, []);

  const set = <K extends keyof State>(k: K, v: State[K]) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: '' }));
  };

  const payload = () => ({
    ...values,
    startedAt: startedAt.current,
    submissionId: submissionId.current,
    ...readAttribution(),
    website: values.website,
  });

  function validateField(k: keyof State) {
    const r = inquirySchema.safeParse({ ...payload(), privacyAccepted: values.privacyAccepted ? true : false });
    const all = r.success ? {} : flattenZodErrors(r.error);
    setErrors((e) => ({ ...e, [k]: all[k] ?? '' }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting.current) return; // Schutz vor Mehrfachsendung
    setServerError('');
    const parsed = inquirySchema.safeParse(payload());
    if (!parsed.success) {
      const fe = flattenZodErrors(parsed.error);
      setErrors(fe);
      setStatus('idle');
      requestAnimationFrame(() => {
        const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], fieldset[aria-describedby]');
        first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        first?.focus?.();
      });
      return;
    }
    submitting.current = true;
    setStatus('sending');
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setRequestNumber(data.requestNumber ?? '');
        setStatus('success');
        window.dispatchEvent(new CustomEvent('ok:track', { detail: { name: 'form_submit' } }));
        requestAnimationFrame(() => {
          successRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
          successRef.current?.focus();
        });
      } else {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setServerError(data.error ?? 'Die Anfrage konnte nicht gesendet werden.');
        setStatus('error');
        submitting.current = false;
      }
    } catch {
      setServerError('Keine Verbindung zum Server. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.');
      setStatus('error');
      submitting.current = false;
    }
  }

  if (status === 'success') {
    return (
      <div ref={successRef} tabIndex={-1} role="status" className="border-2 border-ink-950 bg-white p-6 outline-none sm:p-10">
        <span className="grid h-12 w-12 place-items-center bg-gold-500 text-ink-950">
          <IconCheck width={26} height={26} strokeWidth={2.5} />
        </span>
        <h2 className="mt-6 text-3xl sm:text-4xl">Vielen Dank für Ihre Anfrage.</h2>
        <p className="mt-4 max-w-prose text-lg text-ink-700">
          Ihre Anfrage wurde erfolgreich übermittelt. Wir werden uns mit Ihnen in Verbindung setzen.
        </p>
        {requestNumber && (
          <p className="mt-6 border-l-4 border-gold-500 bg-ivory-100 px-4 py-3 text-[0.95rem]">
            Ihre Anfragenummer: <strong className="num-tabular">{requestNumber}</strong>
            <span className="block text-ink-600">Bitte halten Sie diese Nummer für Rückfragen bereit. Eine Bestätigung senden wir Ihnen per E-Mail.</span>
          </p>
        )}
        <p className="mt-6 text-ink-700">
          Dringend? Rufen Sie uns an:{' '}
          <a href={phoneHref} className="font-bold underline decoration-gold-500 decoration-2 underline-offset-4">
            {phone}
          </a>
        </p>
      </div>
    );
  }

  const err = (k: keyof State) => errors[k] || undefined;
  const errorCount = Object.values(errors).filter(Boolean).length;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate aria-label="Angebot anfordern" className="space-y-10">
      {errorCount > 0 && (
        <div role="alert" className="flex gap-3 border-l-4 border-danger-600 bg-danger-100 p-4 text-[0.95rem] text-danger-600">
          <IconAlert width={22} height={22} className="mt-0.5 shrink-0" />
          <p className="font-semibold">
            Bitte prüfen Sie {errorCount === 1 ? 'das markierte Feld' : `die ${errorCount} markierten Felder`}.
          </p>
        </div>
      )}
      {status === 'error' && serverError && (
        <div role="alert" className="flex gap-3 border-l-4 border-danger-600 bg-danger-100 p-4 text-[0.95rem] text-danger-600">
          <IconAlert width={22} height={22} className="mt-0.5 shrink-0" />
          <p>
            <span className="font-semibold">{serverError}</span>{' '}
            <a href={phoneHref} className="underline">
              {phone}
            </a>
          </p>
        </div>
      )}

      <fieldset className="space-y-5">
        <legend className="mb-1 flex items-baseline gap-3 font-display text-xl font-bold">
          <span className="num-tabular text-sm font-semibold text-gold-700">01</span> Unternehmensdaten
        </legend>
        <TextField
          label="Name des Restaurants / Unternehmens"
          required
          name="companyName"
          autoComplete="organization"
          value={values.companyName}
          onChange={(e) => set('companyName', e.target.value)}
          onBlur={() => values.companyName && validateField('companyName')}
          error={err('companyName')}
          maxLength={120}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label="Art des Betriebs"
            required
            name="businessType"
            value={values.businessType}
            onChange={(e) => set('businessType', e.target.value)}
            error={err('businessType')}
            placeholder="Bitte wählen"
            options={BUSINESS_TYPES.map((v) => ({ value: v, label: BUSINESS_TYPE_LABEL[v] }))}
          />
          <TextField
            label="Ansprechpartner"
            required
            name="contactPerson"
            autoComplete="name"
            value={values.contactPerson}
            onChange={(e) => set('contactPerson', e.target.value)}
            onBlur={() => values.contactPerson && validateField('contactPerson')}
            error={err('contactPerson')}
            maxLength={100}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="mb-1 flex items-baseline gap-3 font-display text-xl font-bold">
          <span className="num-tabular text-sm font-semibold text-gold-700">02</span> Kontaktdaten
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Telefonnummer"
            required
            type="tel"
            name="phone"
            inputMode="tel"
            autoComplete="tel"
            value={values.phone}
            onChange={(e) => set('phone', e.target.value)}
            onBlur={() => values.phone && validateField('phone')}
            error={err('phone')}
            maxLength={30}
          />
          <TextField
            label="E-Mail-Adresse"
            required
            type="email"
            name="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            value={values.email}
            onChange={(e) => set('email', e.target.value)}
            onBlur={() => values.email && validateField('email')}
            error={err('email')}
            maxLength={254}
          />
        </div>
        <TextField
          label="Straße und Hausnummer"
          required
          name="street"
          autoComplete="street-address"
          value={values.street}
          onChange={(e) => set('street', e.target.value)}
          onBlur={() => values.street && validateField('street')}
          error={err('street')}
          hint="Adresse des Betriebs, an dem das Öl abgeholt werden soll."
          maxLength={120}
        />
        <div className="grid grid-cols-[7.5rem_1fr] gap-5 sm:grid-cols-[10rem_1fr]">
          <TextField
            label="Postleitzahl"
            required
            name="postalCode"
            inputMode="numeric"
            autoComplete="postal-code"
            pattern="[0-9]*"
            value={values.postalCode}
            onChange={(e) => set('postalCode', e.target.value.replace(/\D/g, '').slice(0, 5))}
            onBlur={() => values.postalCode && validateField('postalCode')}
            error={err('postalCode')}
          />
          <TextField
            label="Ort"
            required
            name="city"
            autoComplete="address-level2"
            value={values.city}
            onChange={(e) => set('city', e.target.value)}
            onBlur={() => values.city && validateField('city')}
            error={err('city')}
            maxLength={80}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-6">
        <legend className="mb-1 flex items-baseline gap-3 font-display text-xl font-bold">
          <span className="num-tabular text-sm font-semibold text-gold-700">03</span> Informationen zum Altspeiseöl
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label="Art des Speiseöls"
            required
            name="oilType"
            value={values.oilType}
            onChange={(e) => set('oilType', e.target.value)}
            error={err('oilType')}
            placeholder="Bitte wählen"
            options={[...oilTypes, 'Weiß ich nicht / Sonstiges'].map((v) => ({ value: v, label: v }))}
          />
          <SelectField
            label="Geschätzte monatliche Altspeiseölmenge"
            required
            name="monthlyVolume"
            value={values.monthlyVolume}
            onChange={(e) => set('monthlyVolume', e.target.value)}
            error={err('monthlyVolume')}
            placeholder="Bitte wählen"
            options={MONTHLY_VOLUMES.map((v) => ({ value: v, label: MONTHLY_VOLUME_LABEL[v] }))}
          />
        </div>
        <RadioCards
          legend="Haben Sie bereits einen Sammelbehälter für Ihr Altspeiseöl?"
          name="hasContainer"
          required
          value={values.hasContainer}
          onChange={(v) => set('hasContainer', v)}
          error={err('hasContainer')}
          options={CONTAINER_OPTIONS.map((v) => ({ value: v, label: CONTAINER_LABEL[v] }))}
        />
        <RadioCards
          legend="Gewünschte Abholung"
          name="pickupPreference"
          required
          value={values.pickupPreference}
          onChange={(v) => set('pickupPreference', v)}
          error={err('pickupPreference')}
          options={PICKUP_PREFERENCES.map((v) => ({ value: v, label: PICKUP_PREFERENCE_LABEL[v] }))}
        />
        <TextAreaField
          label="Zusätzliche Nachricht"
          name="message"
          value={values.message}
          onChange={(e) => set('message', e.target.value)}
          error={err('message')}
          hint="Optional – z. B. Zugang zum Lagerplatz, Wunschzeiten oder Fragen."
          maxLength={2000}
          rows={4}
        />
      </fieldset>

      {/* Honeypot: für Menschen unsichtbar, Bots füllen es aus */}
      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>
          Website (nicht ausfüllen)
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set('website', e.target.value)} />
        </label>
      </div>

      <div className="space-y-5 border-t border-ink-200 pt-8">
        <div>
          <label className="flex cursor-pointer items-start gap-3 text-[0.95rem] leading-snug">
            <input
              type="checkbox"
              name="privacyAccepted"
              checked={values.privacyAccepted}
              onChange={(e) => set('privacyAccepted', e.target.checked)}
              aria-invalid={err('privacyAccepted') ? true : undefined}
              aria-describedby={err('privacyAccepted') ? `${idPrefix}-privacy-err` : undefined}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#191919]"
            />
            <span>
              Ich habe die{' '}
              <Link href="/datenschutz" target="_blank" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
                Datenschutzerklärung
              </Link>{' '}
              zur Kenntnis genommen und bin damit einverstanden, dass meine Angaben zur Bearbeitung der Anfrage gespeichert und verarbeitet werden.
              <span aria-hidden="true" className="text-danger-600">
                {' '}
                *
              </span>
            </span>
          </label>
          {err('privacyAccepted') && (
            <p id={`${idPrefix}-privacy-err`} className="field-error" role="alert">
              {err('privacyAccepted')}
            </p>
          )}
          <p className="mt-3 text-[0.85rem] leading-relaxed text-ink-600">
            Hinweis zum Datenschutz: Ihre Angaben verwenden wir ausschließlich, um Ihre Anfrage zu beantworten und ein Angebot vorzubereiten. Details und Ihre Rechte finden Sie in der Datenschutzerklärung.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <button type="submit" className="btn btn-primary w-full sm:w-auto sm:min-w-72" disabled={status === 'sending'} aria-busy={status === 'sending'}>
            {status === 'sending' ? (
              <>
                <Spinner /> Wird gesendet …
              </>
            ) : (
              submitLabel
            )}
          </button>
          <a href={phoneHref} className="inline-flex items-center gap-2 font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
            <IconPhone width={18} height={18} /> oder anrufen: {phone}
          </a>
        </div>
        <p className="text-[0.8rem] text-ink-600">
          <span aria-hidden="true">*</span> Pflichtfelder
        </p>
      </div>
    </form>
  );
}
