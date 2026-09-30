import { prisma } from "@/lib/prisma";
import { Prisma, SystemRole } from "@prisma/client";

export type NotificationType =
  | "TRANSFER_PENDING"
  | "TRANSFER_VALIDATED"
  | "TRANSFER_REFUSED"
  | "STOCK_TRANSFER_PENDING"
  | "STOCK_TRANSFER_VALIDATED"
  | "STOCK_TRANSFER_SHIPPED"
  | "RECEPTION_PENDING";

export interface CreateNotificationInput {
  userId:  string;
  type:    NotificationType;
  title:   string;
  message: string;
  data?:   Prisma.InputJsonValue;
}

export async function createNotification(input: CreateNotificationInput) {
  return prisma.notification.create({ data: input });
}

export async function createNotificationsForRole(
  roles: SystemRole[],
  input: Omit<CreateNotificationInput, "userId">
) {
  const users = await prisma.user.findMany({
    where: { systemRole: { in: roles }, isActive: true },
    select: { id: true },
  });
  if (users.length === 0) return;
  await prisma.notification.createMany({
    data: users.map((u) => ({ ...input, userId: u.id })),
  });
}

export async function getUnreadCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, read: false } });
}

export async function listForUser(userId: string, limit = 20) {
  return prisma.notification.findMany({
    where:   { userId },
    orderBy: { createdAt: "desc" },
    take:    limit,
  });
}

export async function markAsRead(id: string, userId: string) {
  return prisma.notification.updateMany({
    where: { id, userId },
    data:  { read: true },
  });
}

export async function markAllRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, read: false },
    data:  { read: true },
  });
}
