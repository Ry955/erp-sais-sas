import { prisma } from "@/lib/prisma";

interface AuditParams {
  userId?: string;
  userEmail?: string;
  action: string;
  resource: string;
  resourceId?: string;
  oldValue?: unknown;
  newValue?: unknown;
  ipAddress?: string;
  userAgent?: string;
}

export async function writeAuditLog(params: AuditParams) {
  // Audit failures must never surface to the user or roll back business operations
  try {
    await prisma.auditLog.create({
      data: {
        userId:     params.userId,
        userEmail:  params.userEmail,
        action:     params.action,
        resource:   params.resource,
        resourceId: params.resourceId,
        oldValue:   params.oldValue ? JSON.parse(JSON.stringify(params.oldValue)) : undefined,
        newValue:   params.newValue ? JSON.parse(JSON.stringify(params.newValue)) : undefined,
        ipAddress:  params.ipAddress,
        userAgent:  params.userAgent,
      },
    });
  } catch {
    // Silent — audit log is observability, not transactional integrity
  }
}
