import { prisma } from "@/lib/prisma";
import { randomBytes } from "node:crypto";
import { writeAuditLog } from "@/lib/audit";

export interface GuaranteeCreateInput {
  brand:          string;
  purchaseDate:   string;
  durationMonths: number;
  customerId?:    string;
  articleId?:     string;
  saleId?:        string;
  notes?:         string;
}

function generateSerial(): string {
  const part1 = randomBytes(2).toString("hex").toUpperCase();
  const part2 = randomBytes(2).toString("hex").toUpperCase();
  const part3 = randomBytes(2).toString("hex").toUpperCase();
  return `GRT-${part1}-${part2}-${part3}`;
}

export async function createGuarantee(data: GuaranteeCreateInput, userId: string) {
  // Cross-reference integrity — when saleId is set, it must belong to the declared customer
  if (data.saleId && data.customerId) {
    const sale = await prisma.sale.findUnique({ where: { id: data.saleId }, select: { customerId: true } });
    if (!sale) throw new Error("Vente introuvable");
    if (sale.customerId !== data.customerId) throw new Error("Ce client n'est pas associé à cette vente");
  }

  let serialNumber = generateSerial();
  while (await prisma.guaranteeCertificate.findUnique({ where: { serialNumber } })) {
    serialNumber = generateSerial();
  }

  const purchaseDate = new Date(data.purchaseDate);
  const expiresAt    = new Date(purchaseDate);
  expiresAt.setMonth(expiresAt.getMonth() + data.durationMonths);

  const cert = await prisma.guaranteeCertificate.create({
    data: {
      serialNumber,
      brand:          data.brand,
      purchaseDate,
      durationMonths: data.durationMonths,
      expiresAt,
      customerId:     data.customerId || null,
      articleId:      data.articleId  || null,
      saleId:         data.saleId     || null,
      notes:          data.notes      || null,
      createdById:    userId,
    },
    include: {
      customer: { select: { firstName: true, lastName: true } },
      article:  { select: { designation: true } },
    },
  });

  await writeAuditLog({ userId, action: "CREATE", resource: "GuaranteeCertificate", resourceId: cert.id,
    newValue: { serialNumber, brand: data.brand, durationMonths: data.durationMonths } });
  return cert;
}

export async function listGuarantees(search?: string) {
  return prisma.guaranteeCertificate.findMany({
    where: search ? {
      OR: [
        { serialNumber: { contains: search } },
        { brand:        { contains: search } },
        { customer:     { OR: [{ firstName: { contains: search } }, { lastName: { contains: search } }] } },
      ],
    } : undefined,
    include: {
      customer:  { select: { id: true, firstName: true, lastName: true, code: true } },
      article:   { select: { id: true, designation: true, code: true } },
      createdBy: { select: { firstName: true, lastName: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
}

export async function getGuaranteeById(id: string) {
  return prisma.guaranteeCertificate.findUnique({
    where: { id },
    include: {
      customer:  { select: { id: true, firstName: true, lastName: true, code: true, phone: true, email: true } },
      article:   { select: { id: true, designation: true, code: true } },
      createdBy: { select: { firstName: true, lastName: true } },
    },
  });
}

export type GuaranteeRow    = Awaited<ReturnType<typeof listGuarantees>>[number];
export type GuaranteeDetail = NonNullable<Awaited<ReturnType<typeof getGuaranteeById>>>;
