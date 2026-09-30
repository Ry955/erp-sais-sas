import { prisma } from "@/lib/prisma";
import { randomBytes } from "node:crypto";
import { writeAuditLog } from "@/lib/audit";

export interface CreditCreateInput {
  customerId:     string;
  totalAmount:    number;
  installments:   number;
  startDate:      string;
  notes?:         string;
}

function generateRef(): string {
  return `CRD-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

export async function createCredit(data: CreditCreateInput, userId: string) {
  let reference = generateRef();
  while (await prisma.customerCredit.findUnique({ where: { reference } })) {
    reference = generateRef();
  }

  const installmentAmount = Math.round((data.totalAmount / data.installments) * 100) / 100;
  const startDate = new Date(data.startDate);

  // Last installment absorbs the rounding remainder — ensures SUM === totalAmount exactly
  const lastInstallmentAmount = Math.round((data.totalAmount - installmentAmount * (data.installments - 1)) * 100) / 100;
  // Guard: rounding can make last installment negative when total is very small vs. N
  if (lastInstallmentAmount < 0.01) {
    throw new Error(`Montant trop faible pour ${data.installments} mensualités`);
  }
  const installmentData = Array.from({ length: data.installments }, (_, i) => {
    const dueDate = new Date(startDate);
    dueDate.setMonth(dueDate.getMonth() + i + 1);
    return { dueDate, amount: i === data.installments - 1 ? lastInstallmentAmount : installmentAmount };
  });

  const credit = await prisma.customerCredit.create({
    data: {
      reference,
      customerId:  data.customerId,
      totalAmount: data.totalAmount,
      paidAmount:  0,
      notes:       data.notes || null,
      status:      "ACTIVE",
      createdById: userId,
      installments: { createMany: { data: installmentData } },
    },
    include: { installments: true, customer: { select: { firstName: true, lastName: true } } },
  });

  await writeAuditLog({ userId, action: "CREATE", resource: "CustomerCredit", resourceId: credit.id,
    newValue: { reference, customerId: data.customerId, totalAmount: data.totalAmount, installments: data.installments } });
  return credit;
}

export async function listCredits(search?: string, page = 1, pageSize = 50, overdueOnly = false) {
  const searchClause = search ? {
    OR: [
      { reference: { contains: search } },
      { customer:  { firstName: { contains: search } } },
      { customer:  { lastName:  { contains: search } } },
    ],
  } : undefined;

  const overdueClause = overdueOnly
    ? { installments: { some: { status: "PENDING" as const, dueDate: { lt: new Date() } } } }
    : undefined;

  const where = searchClause && overdueClause
    ? { AND: [searchClause, overdueClause] }
    : searchClause ?? overdueClause ?? undefined;

  const [credits, total] = await Promise.all([
    prisma.customerCredit.findMany({
      where,
      include: {
        customer:     { select: { id: true, firstName: true, lastName: true, code: true } },
        installments: { select: { status: true, amount: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.customerCredit.count({ where }),
  ]);

  return { credits, total, totalPages: Math.ceil(total / pageSize), page, pageSize };
}

export async function getCreditById(id: string) {
  return prisma.customerCredit.findUnique({
    where: { id },
    include: {
      customer:     { select: { id: true, firstName: true, lastName: true, code: true, phone: true } },
      installments: { orderBy: { dueDate: "asc" } },
      createdBy:    { select: { firstName: true, lastName: true } },
    },
  });
}

export async function payInstallment(installmentId: string, userId?: string) {
  // paidAmount is always the DB face value — never accepted from caller to prevent over/under-payment attacks
  let paidAmount = 0;

  await prisma.$transaction(async (tx) => {
    const inst = await tx.creditInstallment.findUnique({
      where:   { id: installmentId },
      include: { credit: true },
    });
    if (!inst) throw new Error("Mensualité introuvable");

    paidAmount = Number(inst.amount);

    // Atomic guard — concurrent duplicate pay returns count=0
    const updated = await tx.creditInstallment.updateMany({
      where: { id: installmentId, status: "PENDING" },
      data:  { status: "PAID", paidAt: new Date(), paidAmount },
    });
    if (updated.count === 0) throw new Error("Mensualité déjà payée");

    const credit = await tx.customerCredit.update({
      where:   { id: inst.creditId },
      data:    { paidAmount: { increment: paidAmount } },
      include: { installments: true },
    });

    const allPaid = credit.installments.every((i) => i.status === "PAID" || i.id === installmentId);
    if (allPaid) {
      await tx.customerCredit.update({
        where: { id: inst.creditId },
        data:  { status: "PAID" },
      });
    }
  });

  await writeAuditLog({ userId, action: "PAY_INSTALLMENT", resource: "CreditInstallment",
    resourceId: installmentId, newValue: { paidAmount } });
}

export type CreditListResult = Awaited<ReturnType<typeof listCredits>>;
export type CreditRow        = CreditListResult["credits"][number];
export type CreditDetail     = NonNullable<Awaited<ReturnType<typeof getCreditById>>>;
