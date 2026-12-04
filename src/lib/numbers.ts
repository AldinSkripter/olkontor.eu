import 'server-only';
import { db } from './db';

async function next(key: string): Promise<number> {
  const row = await db.counter.upsert({
    where: { key },
    create: { key, value: 1 },
    update: { value: { increment: 1 } },
  });
  return row.value;
}

const pad = (n: number, w: number) => String(n).padStart(w, '0');
const year = () => new Date().getFullYear();

export const nextCustomerNumber = async () => `K-${pad(await next('customer'), 5)}`;
export const nextInquiryNumber = async () => `ANF-${year()}-${pad(await next(`inquiry:${year()}`), 4)}`;
export const nextMessageNumber = async () => `MSG-${year()}-${pad(await next(`message:${year()}`), 4)}`;
export const nextPickupNumber = async () => `AB-${year()}-${pad(await next(`pickup:${year()}`), 4)}`;
export const nextOfferNumber = async () => `ANG-${year()}-${pad(await next(`offer:${year()}`), 4)}`;
