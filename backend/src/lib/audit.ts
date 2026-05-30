import { Prisma } from '@prisma/client';
import prisma from './prisma';

interface AuditLogInput {
  actorType: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string;
  metadata?: Prisma.InputJsonValue;
  ip?: string;
  userAgent?: string;
}

export async function createAuditLog(input: AuditLogInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorType: input.actorType,
        actorId: input.actorId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId || null,
        metadata: input.metadata ?? undefined,
        ip: input.ip || null,
        userAgent: input.userAgent || null,
      },
    });
  } catch (error) {
    // Don't let audit logging failures crash the main operation
    console.error('Failed to create audit log:', error);
  }
}
