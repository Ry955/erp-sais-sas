import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { getSystemUserId } from "@/lib/system-user";
import type { TransferCreateInput } from "@/schemas/transfer.schema";
import { createNotification, createNotificationsForRole } from "./notification.service";

// ─── Création (statut DRAFT — aucun mouvement de stock) ───────────────────────

export async function createTransfer(data: TransferCreateInput, userId?: string) {
  const uid = userId ?? await getSystemUserId();

  const transfer = await prisma.transfer.create({
    data: {
      fromLocationId: data.fromLocationId,
      toLocationId:   data.toLocationId,
      requestedBy:    uid,
      status:         "DRAFT",
      notes:          data.notes,
      lines: {
        create: data.lines.map((l) => ({
          articleId: l.articleId,
          requested: l.quantity,
        })),
      },
    },
  });

  await writeAuditLog({ userId, action: "CREATE", resource: "Transfer", resourceId: transfer.id, newValue: data });

  await createNotificationsForRole(["ADMIN", "MANAGER"], {
    type:    "STOCK_TRANSFER_PENDING",
    title:   "Nouveau transfert de stock",
    message: `Demande de transfert créée — ${data.lines.length} article(s)`,
    data:    { transferId: transfer.id },
  });

  return transfer;
}

// ─── Validation DRAFT → VALIDATED ─────────────────────────────────────────────

export async function validateTransfer(id: string, userId?: string) {
  const uid = userId ?? await getSystemUserId();
  const transfer = await prisma.transfer.findUnique({ where: { id } });
  if (!transfer) throw new Error("Transfert introuvable");

  // Atomic status guard — updateMany returns count=0 if not DRAFT, preventing double-validation
  const result = await prisma.transfer.updateMany({
    where: { id, status: "DRAFT" },
    data:  { status: "VALIDATED", validatedBy: uid, validatedAt: new Date() },
  });
  if (result.count === 0) throw new Error("Seul un brouillon peut être validé");

  await writeAuditLog({ userId: uid, action: "VALIDATE", resource: "Transfer", resourceId: id });

  if (transfer.requestedBy !== uid) {
    await createNotification({
      userId:  transfer.requestedBy,
      type:    "STOCK_TRANSFER_VALIDATED",
      title:   "Transfert de stock validé",
      message: `Votre demande de transfert a été validée`,
      data:    { transferId: id },
    });
  }

  return prisma.transfer.findUniqueOrThrow({ where: { id } });
}

// ─── Expédition VALIDATED → SHIPPED + décrément stock source ──────────────────

export async function shipTransfer(id: string, userId?: string) {
  const uid = userId ?? await getSystemUserId();

  const transfer = await prisma.transfer.findUnique({
    where:   { id },
    include: { lines: { include: { article: { select: { designation: true } } } } },
  });
  if (!transfer) throw new Error("Transfert introuvable");
  if (transfer.status !== "VALIDATED") throw new Error("Seul un transfert validé peut être expédié");

  const shipped = await prisma.$transaction(async (tx) => {
    for (const line of transfer.lines) {
      const qty = Number(line.requested);

      // Atomic guard — prevents concurrent transfers from double-decrementing the same stock
      const stockGuard = await tx.stock.updateMany({
        where: {
          articleId:  line.articleId,
          locationId: transfer.fromLocationId,
          variantId:  null,
          available:  { gte: qty },
        },
        data: { physical: { decrement: qty }, available: { decrement: qty } },
      });
      if (stockGuard.count === 0) {
        throw new Error(
          `Stock insuffisant pour "${line.article.designation}" (demandé : ${qty})`
        );
      }

      await tx.stockMovement.create({
        data: { articleId: line.articleId, locationId: transfer.fromLocationId,
                type: "TRANSFER_OUT", quantity: qty, userId: uid, reference: id },
      });

      await tx.transferLine.update({ where: { id: line.id }, data: { shipped: qty } });
    }

    // Atomic status transition — prevents duplicate shipping under concurrent requests
    const result = await tx.transfer.updateMany({
      where: { id, status: "VALIDATED" },
      data:  { status: "SHIPPED", shippedBy: uid, shippedAt: new Date() },
    });
    if (result.count === 0) throw new Error("Transfert déjà expédié");

    return tx.transfer.findUniqueOrThrow({ where: { id } });
  });

  await writeAuditLog({ userId: uid, action: "SHIP", resource: "Transfer", resourceId: id });

  await createNotificationsForRole(["WAREHOUSE"], {
    type:    "STOCK_TRANSFER_SHIPPED",
    title:   "Transfert expédié — réception à confirmer",
    message: `Un transfert de ${transfer.lines.length} article(s) est en route`,
    data:    { transferId: id },
  });

  return shipped;
}

// ─── Réception SHIPPED → RECEIVED + incrément stock destination ───────────────

export async function receiveTransfer(id: string, userId?: string) {
  const uid = userId ?? await getSystemUserId();

  const transfer = await prisma.transfer.findUnique({
    where:   { id },
    include: { lines: true },
  });
  if (!transfer) throw new Error("Transfert introuvable");
  if (transfer.status !== "SHIPPED") throw new Error("Seul un transfert expédié peut être réceptionné");

  const received = await prisma.$transaction(async (tx) => {
    for (const line of transfer.lines) {
      const qty = Number(line.shipped ?? line.requested);

      const dstStock = await tx.stock.findFirst({
        where: { articleId: line.articleId, locationId: transfer.toLocationId, variantId: null },
      });
      if (dstStock) {
        await tx.stock.update({
          where: { id: dstStock.id },
          data:  { physical: { increment: qty }, available: { increment: qty } },
        });
      } else {
        await tx.stock.create({
          data: { articleId: line.articleId, locationId: transfer.toLocationId,
                  physical: qty, available: qty, reserved: 0, inTransit: 0 },
        });
      }

      await tx.stockMovement.create({
        data: { articleId: line.articleId, locationId: transfer.toLocationId,
                type: "TRANSFER_IN", quantity: qty, userId: uid, reference: id },
      });

      await tx.transferLine.update({ where: { id: line.id }, data: { received: qty } });
    }

    // Atomic status transition — prevents double-reception under concurrent requests
    const result = await tx.transfer.updateMany({
      where: { id, status: "SHIPPED" },
      data:  { status: "RECEIVED", receivedBy: uid, receivedAt: new Date() },
    });
    if (result.count === 0) throw new Error("Transfert déjà réceptionné");

    return tx.transfer.findUniqueOrThrow({ where: { id } });
  });

  await writeAuditLog({ userId: uid, action: "RECEIVE", resource: "Transfer", resourceId: id });

  return received;
}

// ─── Annulation DRAFT/VALIDATED → CANCELLED ───────────────────────────────────

export async function cancelTransfer(id: string, userId?: string) {
  const uid = userId ?? await getSystemUserId();

  // Atomic status guard — updateMany returns count=0 if SHIPPED or beyond, preventing invalid cancellation
  const result = await prisma.transfer.updateMany({
    where: { id, status: { in: ["DRAFT", "VALIDATED"] } },
    data:  { status: "CANCELLED" },
  });
  if (result.count === 0) throw new Error("Seul un brouillon ou un transfert validé peut être annulé");

  await writeAuditLog({ userId: uid, action: "CANCEL", resource: "Transfer", resourceId: id });

  return prisma.transfer.findUniqueOrThrow({ where: { id } });
}

// ─── Lecture ──────────────────────────────────────────────────────────────────

export async function getTransferById(id: string) {
  return prisma.transfer.findUnique({
    where:   { id },
    include: {
      fromLocation: { select: { name: true, code: true } },
      toLocation:   { select: { name: true, code: true } },
      lines: {
        include: { article: { select: { id: true, code: true, designation: true } } },
        orderBy: { id: "asc" },
      },
    },
  });
}

export async function listTransfers(statusFilter?: string) {
  return prisma.transfer.findMany({
    where:   statusFilter ? { status: statusFilter as never } : undefined,
    include: {
      fromLocation: { select: { name: true, code: true } },
      toLocation:   { select: { name: true, code: true } },
      lines:        { select: { id: true } },
    },
    orderBy: { requestedAt: "desc" },
    take: 200,
  });
}

export async function countTransfersByStatus(statuses: string[]): Promise<Record<string, number>> {
  const rows = await prisma.transfer.groupBy({
    by:    ["status"],
    where: { status: { in: statuses as never[] } },
    _count: { _all: true },
  });
  return Object.fromEntries(rows.map((r) => [r.status, r._count._all]));
}

export type TransferRow    = Awaited<ReturnType<typeof listTransfers>>[number];
export type TransferDetail = NonNullable<Awaited<ReturnType<typeof getTransferById>>>;
