import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { getSystemUserId } from "@/lib/system-user";
import { randomBytes } from "node:crypto";
import type { ReceptionCreateInput } from "@/schemas/reception.schema";

function generateReference() {
  const d   = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `REC-${ymd}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function createReception(data: ReceptionCreateInput, userId?: string) {
  const uid = userId ?? await getSystemUserId();

  const totalAmount = data.lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0);
  const reference   = data.reference?.trim() || generateReference();

  const receipt = await prisma.$transaction(async (tx) => {
    // Reference uniqueness check is inside the transaction to prevent TOCTOU
    if (data.reference?.trim()) {
      const existing = await tx.purchaseOrder.findUnique({ where: { reference: data.reference.trim() } });
      if (existing) throw new Error(`La référence "${data.reference.trim()}" existe déjà.`);
    }

    // 1. Commande fournisseur (simplifiée, statut RECEIVED direct)
    const order = await tx.purchaseOrder.create({
      data: {
        reference,
        supplierId:  data.supplierId,
        locationId:  data.locationId,
        status:      "RECEIVED",
        totalAmount,
        userId:      uid,
        lines: {
          create: data.lines.map((l) => ({
            articleId: l.articleId,
            quantity:  l.quantity,
            unitPrice: l.unitPrice,
          })),
        },
      },
    });

    // 2. Bon de réception
    const gr = await tx.goodsReceipt.create({
      data: {
        orderId: order.id,
        userId:  uid,
        notes:   data.notes,
        lines: {
          create: data.lines.map((l) => ({
            articleId: l.articleId,
            ordered:   l.quantity,
            received:  l.quantity,
          })),
        },
      },
    });

    // 3. Mise à jour stock + mouvements
    for (const line of data.lines) {
      const existing = await tx.stock.findFirst({
        where: { articleId: line.articleId, locationId: data.locationId, variantId: null },
      });

      if (existing) {
        await tx.stock.update({
          where: { id: existing.id },
          data: {
            physical:  { increment: line.quantity },
            available: { increment: line.quantity },
          },
        });
      } else {
        await tx.stock.create({
          data: {
            articleId:  line.articleId,
            locationId: data.locationId,
            physical:   line.quantity,
            available:  line.quantity,
            reserved:   0,
            inTransit:  0,
          },
        });
      }

      await tx.stockMovement.create({
        data: {
          articleId:  line.articleId,
          locationId: data.locationId,
          type:       "ENTRY",
          quantity:   line.quantity,
          userId:     uid,
          reference:  gr.id,
          reason:     `Réception fournisseur — ${order.reference}`,
        },
      });
    }

    return gr;
  });

  // uid is always resolved (never undefined) — ensures the audit log always has an actor
  await writeAuditLog({
    userId:     uid,
    action:     "CREATE",
    resource:   "GoodsReceipt",
    resourceId: receipt.id,
    newValue:   data,
  });

  return receipt;
}

export async function listReceptions() {
  return prisma.goodsReceipt.findMany({
    include: {
      order: {
        include: {
          supplier: { select: { name: true, code: true } },
          location: { select: { name: true } },
        },
      },
      lines: { select: { id: true, received: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function getReceptionById(id: string) {
  return prisma.goodsReceipt.findUnique({
    where: { id },
    include: {
      order: {
        include: {
          supplier: { select: { name: true, code: true } },
          location: { select: { name: true } },
          lines: {
            include: { article: { select: { code: true, designation: true } } },
          },
        },
      },
      user: { select: { firstName: true, lastName: true } },
      lines: { select: { articleId: true, ordered: true, received: true } },
    },
  });
}

export type ReceptionRow    = Awaited<ReturnType<typeof listReceptions>>[number];
export type ReceptionDetail = NonNullable<Awaited<ReturnType<typeof getReceptionById>>>;
