import 'server-only';
import { db } from './db';
import { logError } from './log';

export type AuditInput = {
  action: string;
  userId?: string | null;
  userEmail?: string | null;
  entityType?: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  ip?: string | null;
};

export async function audit(input: AuditInput) {
  try {
    await db.auditLog.create({
      data: {
        action: input.action,
        userId: input.userId ?? null,
        userEmail: input.userEmail ?? null,
        entityType: input.entityType,
        entityId: input.entityId,
        meta: input.meta as never,
        ip: input.ip ?? null,
      },
    });
  } catch (e) {
    await logError('audit', e);
  }
}
