import { NextResponse } from 'next/server';
import { getApiUser } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { invoiceFileName } from '@/lib/services/invoices';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getApiUser();
  if (!user || user.role !== 'ADMIN') return NextResponse.json({ error: 'Zugriff verweigert.' }, { status: user ? 403 : 401 });
  const { id } = await params;
  const invoice = await db.invoice.findUnique({ where: { id }, select: { number: true, pdf: true } });
  if (!invoice) return NextResponse.json({ error: 'Rechnung nicht gefunden.' }, { status: 404 });
  const mode = new URL(req.url).searchParams.get('download') === '1' ? 'attachment' : 'inline';
  return new NextResponse(new Uint8Array(invoice.pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `${mode}; filename="${invoiceFileName(invoice.number)}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
