import { expect } from '@playwright/test';
import { db } from '../fixtures/db';

export async function expectAuditAction(action: string, entityId?: string) {
  const log = await db.auditLog.findFirst({
    where: { action: action as any, ...(entityId ? { entityId } : {}) },
    orderBy: { createdAt: 'desc' },
  });
  expect(log, `AuditLog ${action}${entityId ? ` for ${entityId}` : ''}`).not.toBeNull();
  return log;
}
