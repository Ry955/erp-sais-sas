import { prisma } from "@/lib/prisma";
import { randomBytes } from "node:crypto";
import { PaymentMethod } from "@prisma/client";
import { createNotification, createNotificationsForRole } from "./notification.service";
import { writeAuditLog } from "@/lib/audit";

export interface CartLine {
  articleId: string;
  quantity:  number;
  unitPrice: number;
  discount:  number;
}

export interface SaleInput {
  sessionId:  string;
  customerId?: string;
  lines:       CartLine[];
  paymentMethod: string;
  paymentAmount: number;
  paymentRef?:   string;
  notes?:        string;
}

function generateSaleRef(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  return `VNT-${date}-${randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function createSale(data: SaleInput, userId: string) {
  if (data.paymentMethod === "LOYALTY_POINTS" && !data.customerId) {
    throw new Error("Un client doit être sélectionné pour un paiement par points");
  }

  let reference = generateSaleRef();
  while (await prisma.sale.findUnique({ where: { reference } })) {
    reference = generateSaleRef();
  }

  const sale = await prisma.$transaction(async (tx) => {
    const [articles, cashSession] = await Promise.all([
      tx.article.findMany({
        where:  { id: { in: data.lines.map((l) => l.articleId) } },
        select: { id: true, salePrice: true, isActive: true, designation: true },
      }),
      tx.cashSession.findUnique({
        where:   { id: data.sessionId },
        include: { register: { select: { locationId: true } } },
      }),
    ]);
    if (!cashSession) throw new Error("Session de caisse introuvable");
    if (cashSession.status !== "OPEN") throw new Error("La session de caisse est fermée");
    const { locationId } = cashSession.register;
    const articleMap = new Map(articles.map((a) => [a.id, a]));

    for (const line of data.lines) {
      const article = articleMap.get(line.articleId);
      if (!article) throw new Error(`Article introuvable`);
      if (!article.isActive) throw new Error(`L'article "${article.designation}" n'est plus disponible`);
      const realPrice = Number(article.salePrice);
      if (line.discount < 0 || line.discount > realPrice) {
        throw new Error(`Remise invalide sur "${article.designation}"`);
      }
    }

    const realTotal = Math.round(
      data.lines.reduce((sum, l) => {
        const realPrice = Number(articleMap.get(l.articleId)!.salePrice);
        const discount  = Math.min(Math.max(l.discount, 0), realPrice);
        return sum + l.quantity * (realPrice - discount);
      }, 0) * 100
    ) / 100;

    // Paiement par points fidélité
    if (data.paymentMethod === "LOYALTY_POINTS" && data.customerId) {
      const card = await tx.loyaltyCard.findUnique({
        where:  { customerId: data.customerId },
        select: { id: true, points: true, isActive: true },
      });
      if (!card?.isActive) throw new Error("Aucune carte fidélité active pour ce client");
      const pointsNeeded = Math.ceil(realTotal);
      if (card.points < pointsNeeded) {
        throw new Error(`Points insuffisants (${card.points} pts disponibles, ${pointsNeeded} requis)`);
      }
      await tx.loyaltyCard.update({
        where: { id: card.id },
        data:  { points: { decrement: pointsNeeded } },
      });
      await tx.loyaltyTransaction.create({
        data: {
          cardId:    card.id,
          type:      "REDEEM",
          points:    pointsNeeded,
          reference: reference,
        },
      });
    }

    const sale = await tx.sale.create({
      data: {
        reference,
        sessionId:  data.sessionId,
        customerId: data.customerId || null,
        userId,
        subtotal:   realTotal,
        discount:   0,
        tax:        0,
        total:      realTotal,
        notes:      data.notes || null,
        lines: {
          createMany: {
            data: data.lines.map((l) => {
              const realPrice = Number(articleMap.get(l.articleId)!.salePrice);
              const discount  = Math.min(Math.max(l.discount, 0), realPrice);
              return {
                articleId: l.articleId,
                quantity:  l.quantity,
                unitPrice: realPrice,
                discount,
                total:     Math.round(l.quantity * (realPrice - discount) * 100) / 100,
              };
            }),
          },
        },
        payments: {
          create: {
            method:    data.paymentMethod as PaymentMethod,
            amount:    realTotal,
            reference: data.paymentRef || null,
          },
        },
      },
    });

    for (const line of data.lines) {
      // Atomic guard — WHERE physical >= qty prevents negative stock and missing rows
      const updated = await tx.stock.updateMany({
        where: {
          articleId:  line.articleId,
          locationId,
          variantId:  null,
          physical:   { gte: line.quantity },
        },
        data: {
          physical:  { decrement: line.quantity },
          available: { decrement: line.quantity },
        },
      });
      if (updated.count === 0) {
        throw new Error(
          `Stock insuffisant pour "${articleMap.get(line.articleId)?.designation ?? line.articleId}"`
        );
      }
      await tx.stockMovement.create({
        data: {
          articleId:  line.articleId,
          locationId,
          type:       "SALE",
          quantity:   -line.quantity,
          userId,
          reference:  sale.reference,
        },
      });
    }

    if (data.customerId) {
      const card = await tx.loyaltyCard.findUnique({ where: { customerId: data.customerId } });
      if (card && data.paymentMethod !== "LOYALTY_POINTS") {
        const pts = Math.floor(realTotal);
        await tx.loyaltyCard.update({
          where: { id: card.id },
          data:  { points: { increment: pts } },
        });
        await tx.loyaltyTransaction.create({
          data: { cardId: card.id, type: "EARN", points: pts, reference: sale.reference },
        });
      }
    }

    return sale;
  });

  // Intentionally outside the transaction — audit failure must not roll back a completed sale
  await writeAuditLog({ userId, action: "CREATE", resource: "Sale", resourceId: sale.reference,
    newValue: { total: sale.total, lines: data.lines.length } });

  return sale;
}

export interface CreditSaleInput {
  sessionId:     string;
  customerId:    string;
  lines:         CartLine[];
  installments:  number;
  paymentMethod?: string;
  notes?:        string;
}

function generateCreditRef(): string {
  return `CRD-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

export async function createSaleOnCredit(data: CreditSaleInput, userId: string) {
  if (data.paymentMethod === "LOYALTY_POINTS") {
    throw new Error("Le paiement par points fidélité n'est pas disponible pour une vente à crédit");
  }

  let reference = generateSaleRef();
  while (await prisma.sale.findUnique({ where: { reference } })) {
    reference = generateSaleRef();
  }

  let creditRef = generateCreditRef();
  while (await prisma.customerCredit.findUnique({ where: { reference: creditRef } })) {
    creditRef = generateCreditRef();
  }

  const result = await prisma.$transaction(async (tx) => {
    const [articles, cashSession] = await Promise.all([
      tx.article.findMany({
        where:  { id: { in: data.lines.map((l) => l.articleId) } },
        select: { id: true, salePrice: true, isActive: true, designation: true },
      }),
      tx.cashSession.findUnique({
        where:   { id: data.sessionId },
        include: { register: { select: { locationId: true } } },
      }),
    ]);
    if (!cashSession) throw new Error("Session de caisse introuvable");
    if (cashSession.status !== "OPEN") throw new Error("La session de caisse est fermée");
    const { locationId } = cashSession.register;
    const articleMap = new Map(articles.map((a) => [a.id, a]));

    for (const line of data.lines) {
      const article = articleMap.get(line.articleId);
      if (!article) throw new Error(`Article introuvable`);
      if (!article.isActive) throw new Error(`L'article "${article.designation}" n'est plus disponible`);
      const realPrice = Number(article.salePrice);
      if (line.discount < 0 || line.discount > realPrice) {
        throw new Error(`Remise invalide sur "${article.designation}"`);
      }
    }

    const realTotal = Math.round(
      data.lines.reduce((sum, l) => {
        const realPrice = Number(articleMap.get(l.articleId)!.salePrice);
        const discount  = Math.min(Math.max(l.discount, 0), realPrice);
        return sum + l.quantity * (realPrice - discount);
      }, 0) * 100
    ) / 100;

    if (realTotal <= 0) throw new Error("Le montant total doit être supérieur à 0");

    // Last installment absorbs rounding remainder — ensures SUM === total exactly
    const installmentAmount = Math.round((realTotal / data.installments) * 100) / 100;
    const lastInstallmentAmount = Math.round((realTotal - installmentAmount * (data.installments - 1)) * 100) / 100;
    // Guard: rounding can make last installment negative when total is very small vs. N
    if (lastInstallmentAmount < 0.01) {
      throw new Error(`Montant trop faible pour ${data.installments} mensualités`);
    }
    const installmentData = Array.from({ length: data.installments }, (_, i) => {
      const dueDate = new Date();
      dueDate.setMonth(dueDate.getMonth() + i + 1);
      return { dueDate, amount: i === data.installments - 1 ? lastInstallmentAmount : installmentAmount };
    });

    const sale = await tx.sale.create({
      data: {
        reference,
        sessionId:  data.sessionId,
        customerId: data.customerId,
        userId,
        subtotal:   realTotal,
        discount:   0,
        tax:        0,
        total:      realTotal,
        notes:      data.notes || null,
        lines: {
          createMany: {
            data: data.lines.map((l) => {
              const realPrice = Number(articleMap.get(l.articleId)!.salePrice);
              const discount  = Math.min(Math.max(l.discount, 0), realPrice);
              return {
                articleId: l.articleId,
                quantity:  l.quantity,
                unitPrice: realPrice,
                discount,
                total:     Math.round(l.quantity * (realPrice - discount) * 100) / 100,
              };
            }),
          },
        },
      },
    });

    await tx.customerCredit.create({
      data: {
        reference:   creditRef,
        customerId:  data.customerId,
        totalAmount: realTotal,
        paidAmount:  0,
        notes:       `Vente POS ${reference}`,
        status:      "ACTIVE",
        createdById: userId,
        installments: { createMany: { data: installmentData } },
      },
    });

    for (const line of data.lines) {
      // Atomic guard — WHERE physical >= qty prevents negative stock under concurrent requests
      const updated = await tx.stock.updateMany({
        where: {
          articleId:  line.articleId,
          locationId,
          variantId:  null,
          physical:   { gte: line.quantity },
        },
        data: {
          physical:  { decrement: line.quantity },
          available: { decrement: line.quantity },
        },
      });
      if (updated.count === 0) {
        throw new Error(
          `Stock insuffisant pour "${articleMap.get(line.articleId)?.designation ?? line.articleId}"`
        );
      }
      await tx.stockMovement.create({
        data: {
          articleId:  line.articleId,
          locationId,
          type:       "SALE",
          quantity:   -line.quantity,
          userId,
          reference:  sale.reference,
        },
      });
    }

    const card = await tx.loyaltyCard.findUnique({ where: { customerId: data.customerId } });
    if (card) {
      const pts = Math.floor(realTotal);
      await tx.loyaltyCard.update({ where: { id: card.id }, data: { points: { increment: pts } } });
      await tx.loyaltyTransaction.create({
        data: { cardId: card.id, type: "EARN", points: pts, reference: sale.reference },
      });
    }

    return { sale, creditRef };
  });

  // Intentionally outside the transaction — audit failure must not roll back a completed sale
  await writeAuditLog({ userId, action: "CREATE_CREDIT_SALE", resource: "Sale", resourceId: result.sale.reference,
    newValue: { creditRef: result.creditRef, total: result.sale.total, installments: data.installments } });

  return result;
}

export async function getOpenSession(userId: string) {
  return prisma.cashSession.findFirst({
    where:   { userId, status: "OPEN" },
    include: { register: { include: { location: { select: { id: true, name: true } } } } },
  });
}

export async function openSession(registerId: string, openingAmount: number, userId: string) {
  // SERIALIZABLE isolation — prevents two concurrent opens on the same register both passing the uniqueness check
  return prisma.$transaction(async (tx) => {
    const existing = await tx.cashSession.findFirst({
      where: { registerId, status: "OPEN" },
    });
    if (existing) throw new Error("Une session est déjà ouverte sur cette caisse");

    return tx.cashSession.create({
      data: { registerId, userId, openingAmount, status: "OPEN" },
    });
  }, { isolationLevel: "Serializable" });
}

export async function closeSession(sessionId: string, closingAmount: number) {
  // SERIALIZABLE prevents a concurrent sale from committing between the aggregate read
  // and the updateMany, which would produce an incorrect variance.
  return prisma.$transaction(async (tx) => {
    const session = await tx.cashSession.findUnique({ where: { id: sessionId } });
    if (!session) throw new Error("Session introuvable");

    const salesTotal = await tx.sale.aggregate({
      where: { sessionId },
      _sum:  { total: true },
    });
    const expectedAmount = Number(session.openingAmount) + Number(salesTotal._sum.total ?? 0);
    const variance = Math.round((closingAmount - expectedAmount) * 100) / 100;

    const result = await tx.cashSession.updateMany({
      where: { id: sessionId, status: "OPEN" },
      data:  { status: "CLOSED", closingAmount, variance, closedAt: new Date() },
    });
    if (result.count === 0) throw new Error("Session déjà fermée");

    return tx.cashSession.findUniqueOrThrow({ where: { id: sessionId } });
  }, { isolationLevel: "Serializable" });
}

export async function createCashTransfer(sessionId: string, amount: number, notes?: string) {
  const transfer = await prisma.cashTransfer.create({
    data: { sessionId, amount, notes: notes || null },
    include: { session: { include: { user: { select: { firstName: true, lastName: true } } } } },
  });

  await createNotificationsForRole(["ADMIN", "MANAGER"], {
    type:    "TRANSFER_PENDING",
    title:   "Transfert caisse à valider",
    message: `${transfer.session.user.firstName} ${transfer.session.user.lastName} a envoyé un transfert de ${Number(amount).toFixed(2)} €`,
    data:    { transferId: transfer.id, sessionId },
  });

  return transfer;
}

export async function listPendingTransfers() {
  return prisma.cashTransfer.findMany({
    where:   { status: "PENDING" },
    include: { session: { include: { user: { select: { firstName: true, lastName: true } }, register: { select: { name: true } } } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function validateTransfer(transferId: string, managerId: string, note?: string) {
  // Atomic PENDING guard — updateMany returns count=0 if already processed, preventing double-validation
  const updated = await prisma.cashTransfer.updateMany({
    where: { id: transferId, status: "PENDING" },
    data:  { status: "VALIDATED", managerId, managerNote: note || null, validatedAt: new Date() },
  });
  if (updated.count === 0) throw new Error("Transfert introuvable ou déjà traité");

  const transfer = await prisma.cashTransfer.findUnique({
    where:   { id: transferId },
    include: { session: { select: { userId: true } } },
  });
  if (!transfer) throw new Error("Transfert introuvable");

  await writeAuditLog({ userId: managerId, action: "VALIDATE", resource: "CashTransfer", resourceId: transferId });

  await createNotification({
    userId:  transfer.session.userId,
    type:    "TRANSFER_VALIDATED",
    title:   "Transfert validé",
    message: `Votre transfert de ${Number(transfer.amount).toFixed(2)} € a été validé${note ? ` — ${note}` : ""}`,
    data:    { transferId },
  });

  return transfer;
}

export async function refuseTransfer(transferId: string, managerId: string, note?: string) {
  // Atomic PENDING guard — prevents double-refusal under concurrent requests
  const updated = await prisma.cashTransfer.updateMany({
    where: { id: transferId, status: "PENDING" },
    data:  { status: "REFUSED", managerId, managerNote: note || null, validatedAt: new Date() },
  });
  if (updated.count === 0) throw new Error("Transfert introuvable ou déjà traité");

  const transfer = await prisma.cashTransfer.findUnique({
    where:   { id: transferId },
    include: { session: { select: { userId: true } } },
  });
  if (!transfer) throw new Error("Transfert introuvable");

  await writeAuditLog({ userId: managerId, action: "REFUSE", resource: "CashTransfer", resourceId: transferId });

  await createNotification({
    userId:  transfer.session.userId,
    type:    "TRANSFER_REFUSED",
    title:   "Transfert refusé",
    message: `Votre transfert de ${Number(transfer.amount).toFixed(2)} € a été refusé${note ? ` — ${note}` : ""}`,
    data:    { transferId },
  });

  return transfer;
}
