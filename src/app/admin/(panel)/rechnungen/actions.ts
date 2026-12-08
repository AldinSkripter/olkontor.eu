'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { defineAction, fz, UserError } from '@/lib/admin/action';
import { logError } from '@/lib/log';
import { invoiceFormSchema } from '@/lib/services/invoice-logic';
import { issueInvoice, sendInvoice } from '@/lib/services/invoices';
import { emailField, flattenZodErrors } from '@/lib/validation/common';

export const issueInvoiceAction = defineAction({ schema: z.looseObject({
  description: z.array(z.string()).max(50),
  quantity: z.array(z.string()).max(50),
  price: z.array(z.string()).max(50),
  paid: fz.bool,
  sendNow: fz.bool,
}), role: 'admin' }, async (input, ctx) => {
  const form = invoiceFormSchema.safeParse({
    ...input,
    positions: input.description.map((description, i) => ({ description, quantity: input.quantity[i], unitCents: input.price[i] })),
  });
  if (!form.success) throw new UserError('Bitte prüfen Sie die markierten Angaben.', flattenZodErrors(form.error));

  const invoice = await issueInvoice(form.data);
  let result = invoice.created ? '?versand=ausgestellt' : '';
  if (invoice.created) {
    await ctx.log('invoice.issued', 'invoice', invoice.id);
    if (form.data.sendNow && form.data.recipientEmail) {
      try {
        result = (await sendInvoice(invoice.id, form.data.recipientEmail)).ok ? '?versand=gesendet' : '?versand=fehlgeschlagen';
      } catch (error) {
        result = '?versand=fehlgeschlagen';
        await logError('invoice-mail', error, { invoiceId: invoice.id });
      }
    }
  }
  revalidatePath('/admin/rechnungen');
  redirect(`/admin/rechnungen/${invoice.id}${result}`);
});

export const sendInvoiceAction = defineAction({
  schema: z.object({ id: z.uuid(), to: emailField }), role: 'admin',
}, async ({ id, to }, ctx) => {
  const result = await sendInvoice(id, to);
  revalidatePath(`/admin/rechnungen/${id}`);
  if (!result.ok) throw new UserError('Versand fehlgeschlagen. Die Rechnung ist gespeichert. Details stehen im E-Mail-Protokoll.');
  await ctx.log('invoice.sent', 'invoice', id, { logId: result.logId });
  return { message: 'Rechnung wurde per E-Mail als PDF versendet.' };
});
