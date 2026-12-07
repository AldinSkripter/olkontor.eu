'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { TRADE_CATEGORIES, type TradeCategory, type TradeDirection } from '@/lib/trade';
import { contactSchema } from '@/lib/validation/public-forms';
import { flattenZodErrors } from '@/lib/validation/common';
import { Spinner, TextAreaField, TextField } from '@/components/ui/form';
import { IconAlert, IconCheck } from '@/components/ui/icons';

type State = { name: string; email: string; phone: string; subject: string; message: string; privacyAccepted: boolean; website: string };
const INITIAL: State = { name: '', email: '', phone: '', subject: '', message: '', privacyAccepted: false, website: '' };

type TradeForm = { direction: TradeDirection; category?: TradeCategory; listingId?: string };

export function ContactForm({ phone, phoneHref, trade }: { phone: string; phoneHref: string; trade?: TradeForm }) {
  const [category, setCategory] = useState(trade?.category ?? '');
  const [values, setValues] = useState<State>(INITIAL);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [serverError, setServerError] = useState('');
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
    ...(trade && { trade: { direction: trade.direction, category, listingId: trade.listingId } }),
  });

  function validateField(k: keyof State) {
    const r = contactSchema.safeParse(payload());
    const all = r.success ? {} : flattenZodErrors(r.error);
    setErrors((e) => ({ ...e, [k]: all[k] ?? '' }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting.current) return;
    setServerError('');
    const parsed = contactSchema.safeParse(payload());
    if (!parsed.success) {
      setErrors(flattenZodErrors(parsed.error));
      requestAnimationFrame(() => {
        const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
        first?.scrollIntoView({ block: 'center', behavior: 'smooth' });
        first?.focus();
      });
      return;
    }
    submitting.current = true;
    setStatus('sending');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setStatus('success');
        requestAnimationFrame(() => {
          successRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
          successRef.current?.focus();
        });
      } else {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setServerError(data.error ?? 'Die Nachricht konnte nicht gesendet werden.');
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
      <div ref={successRef} tabIndex={-1} role="status" className="border-2 border-ink-950 bg-white p-6 outline-none sm:p-8">
        <span className="grid h-11 w-11 place-items-center bg-gold-500 text-ink-950">
          <IconCheck width={24} height={24} strokeWidth={2.5} />
        </span>
        <h3 className="mt-5 text-2xl">Vielen Dank für Ihre Nachricht.</h3>
        <p className="mt-3 text-ink-700">Ihre Nachricht wurde übermittelt. Wir melden uns bei Ihnen.</p>
        <p className="mt-4 text-sm text-ink-700">
          Dringend? Rufen Sie an:{' '}
          <a href={phoneHref} className="font-bold underline decoration-gold-500 decoration-2 underline-offset-4">
            {phone}
          </a>
        </p>
      </div>
    );
  }

  const err = (k: keyof State) => errors[k] || undefined;
  const count = Object.values(errors).filter(Boolean).length;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate aria-label="Kontaktformular" className="space-y-5">
      {count > 0 && (
        <div role="alert" className="flex gap-3 border-l-4 border-danger-600 bg-danger-100 p-4 text-[0.95rem] font-semibold text-danger-600">
          <IconAlert width={22} height={22} className="mt-0.5 shrink-0" />
          Bitte prüfen Sie {count === 1 ? 'das markierte Feld' : `die ${count} markierten Felder`}.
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
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Name" required name="name" autoComplete="name" value={values.name} onChange={(e) => set('name', e.target.value)} onBlur={() => values.name && validateField('name')} error={err('name')} maxLength={100} />
        <TextField label="E-Mail-Adresse" required type="email" name="email" inputMode="email" autoComplete="email" autoCapitalize="none" value={values.email} onChange={(e) => set('email', e.target.value)} onBlur={() => values.email && validateField('email')} error={err('email')} maxLength={254} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Telefon (optional)" type="tel" name="phone" inputMode="tel" autoComplete="tel" value={values.phone} onChange={(e) => set('phone', e.target.value)} onBlur={() => values.phone && validateField('phone')} error={err('phone')} maxLength={30} />
        {trade && !trade.listingId && (
          <div>
            <label htmlFor="trade-category" className="a-label">Kategorie *</label>
            <select id="trade-category" name="category" className="a-input" required value={category}
              aria-invalid={!!errors['trade.category']} aria-describedby={errors['trade.category'] ? 'trade-category-error' : undefined}
              onChange={(e) => {
                setCategory(e.target.value);
                setErrors((previous) => ({ ...previous, 'trade.category': '' }));
              }}>
              <option value="">Bitte auswählen</option>
              {Object.entries(TRADE_CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            {errors['trade.category'] && <p id="trade-category-error" className="field-error" role="alert">{errors['trade.category']}</p>}
          </div>
        )}
        {!trade && <TextField label="Betreff (optional)" name="subject" value={values.subject} onChange={(e) => set('subject', e.target.value)} error={err('subject')} maxLength={150} />}
      </div>
      <TextAreaField label={trade?.direction === 'sell' ? 'Fahrzeug oder Maschine beschreiben' : 'Ihre Nachricht'} required name="message" rows={6} value={values.message} onChange={(e) => set('message', e.target.value)} onBlur={() => values.message && validateField('message')} error={err('message')} maxLength={3000} />

      <div aria-hidden="true" className="absolute left-[-9999px] h-0 w-0 overflow-hidden">
        <label>
          Website (nicht ausfüllen)
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set('website', e.target.value)} />
        </label>
      </div>

      <div>
        <label className="flex cursor-pointer items-start gap-3 text-[0.95rem] leading-snug">
          <input
            type="checkbox"
            name="privacyAccepted"
            checked={values.privacyAccepted}
            onChange={(e) => set('privacyAccepted', e.target.checked)}
            aria-invalid={err('privacyAccepted') ? true : undefined}
            aria-describedby={err('privacyAccepted') ? 'contact-privacy-err' : undefined}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#191919]"
          />
          <span>
            Ich habe die{' '}
            <Link href="/datenschutz" target="_blank" className="font-semibold underline decoration-gold-500 decoration-2 underline-offset-4">
              Datenschutzerklärung
            </Link>{' '}
            zur Kenntnis genommen und bin damit einverstanden, dass meine Angaben zur Bearbeitung meiner Nachricht gespeichert und verarbeitet werden.
            <span aria-hidden="true" className="text-danger-600"> *</span>
          </span>
        </label>
        {err('privacyAccepted') && (
          <p id="contact-privacy-err" className="field-error" role="alert">
            {err('privacyAccepted')}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <button type="submit" className="btn btn-primary w-full sm:w-auto sm:min-w-56" disabled={status === 'sending'} aria-busy={status === 'sending'}>
          {status === 'sending' ? (
            <>
              <Spinner /> Wird gesendet …
            </>
          ) : (
            'Nachricht senden'
          )}
        </button>
        <p className="text-[0.8rem] text-ink-600">
          <span aria-hidden="true">*</span> Pflichtfelder
        </p>
      </div>
    </form>
  );
}
