import { db } from './db';

export async function logAudit(params: {
  actorId?: string | null;
  actorName: string;
  source: 'ADMIN_WEB' | 'TELEGRAM' | 'SYSTEM' | 'API';
  action: string;
  entityType: string;
  entityId?: string | null;
  meta?: Record<string, unknown>;
  ipAddress?: string;
}) {
  try {
    await db.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        actorName: params.actorName,
        source: params.source,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metaJson: params.meta ? JSON.stringify(params.meta) : null,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error('[AuditLog] Failed to write audit log:', err);
  }
}
