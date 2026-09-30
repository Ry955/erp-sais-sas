import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import { randomBytes } from "node:crypto";
import type { CustomerCreateInput, CustomerUpdateInput } from "@/schemas/customer.schema";

function generateCode() {
  return `CLI-${randomBytes(3).toString("hex").toUpperCase()}`;
}

function generateCardNumber() {
  return `FID-${Date.now().toString(36).toUpperCase()}-${randomBytes(2).toString("hex").toUpperCase()}`;
}

export async function listCustomers(search?: string, page = 1, pageSize = 50) {
  const where = search ? {
    OR: [
      { firstName: { contains: search } },
      { lastName:  { contains: search } },
      { phone:     { contains: search } },
      { email:     { contains: search } },
      { code:      { contains: search } },
    ],
  } : undefined;

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      include: {
        loyaltyCard: { select: { cardNumber: true, points: true, isActive: true } },
        _count:      { select: { sales: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.customer.count({ where }),
  ]);

  return { customers, total, totalPages: Math.ceil(total / pageSize), page, pageSize };
}

export async function getCustomerById(id: string) {
  return prisma.customer.findUnique({
    where:   { id },
    include: {
      loyaltyCard: { include: { transactions: { orderBy: { createdAt: "desc" }, take: 20 } } },
      sales: {
        orderBy: { createdAt: "desc" },
        take:    50,
        include: { lines: { include: { article: { select: { designation: true } } } } },
      },
      credits: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          reference: true,
          totalAmount: true,
          paidAmount: true,
          status: true,
          createdAt: true,
        },
      },
      guarantees: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          serialNumber: true,
          brand: true,
          purchaseDate: true,
          durationMonths: true,
          expiresAt: true,
          article: { select: { designation: true, code: true } },
        },
      },
    },
  });
}

export async function createCustomer(data: CustomerCreateInput, userId: string) {
  let code = generateCode();
  while (await prisma.customer.findUnique({ where: { code } })) {
    code = generateCode();
  }

  const customer = await prisma.customer.create({
    data: {
      code,
      firstName: data.firstName,
      lastName:  data.lastName,
      phone:     data.phone || null,
      email:     data.email || null,
      address:   data.address || null,
      birthDate: data.birthDate ? new Date(data.birthDate) : null,
      segment:   data.segment,
      loyaltyCard: {
        create: {
          cardNumber: generateCardNumber(),
          points:     0,
          isActive:   true,
        },
      },
    },
  });

  await writeAuditLog({ userId, action: "CREATE", resource: "Customer", resourceId: customer.id, newValue: customer });
  return customer;
}

export async function updateCustomer(id: string, data: CustomerUpdateInput, userId: string) {
  const existing = await prisma.customer.findUnique({ where: { id } });
  if (!existing) throw new Error("Client introuvable");

  const updated = await prisma.customer.update({
    where: { id },
    data: {
      firstName: data.firstName,
      lastName:  data.lastName,
      phone:     data.phone  ?? undefined,
      email:     data.email  ?? undefined,
      address:   data.address ?? undefined,
      segment:   data.segment,
      birthDate: data.birthDate ? new Date(data.birthDate) : undefined,
    },
  });

  await writeAuditLog({ userId, action: "UPDATE", resource: "Customer", resourceId: id, oldValue: existing, newValue: updated });
  return updated;
}

export async function toggleCustomerActive(id: string, userId?: string) {
  const c = await prisma.customer.findUnique({ where: { id } });
  if (!c) throw new Error("Client introuvable");
  const updated = await prisma.customer.update({ where: { id }, data: { isActive: !c.isActive } });
  await writeAuditLog({ userId, action: c.isActive ? "DEACTIVATE" : "ACTIVATE",
    resource: "Customer", resourceId: id, newValue: { isActive: updated.isActive } });
  return updated;
}

export async function addLoyaltyPoints(customerId: string, points: number, reference?: string) {
  const card = await prisma.loyaltyCard.findUnique({ where: { customerId } });
  if (!card) throw new Error("Carte fidélité introuvable");

  await prisma.$transaction([
    prisma.loyaltyCard.update({
      where: { customerId },
      data:  { points: { increment: points } },
    }),
    prisma.loyaltyTransaction.create({
      data: { cardId: card.id, type: "EARN", points, reference },
    }),
  ]);
}

export type CustomerListResult = Awaited<ReturnType<typeof listCustomers>>;
export type CustomerRow        = CustomerListResult["customers"][number];
export type CustomerDetail     = NonNullable<Awaited<ReturnType<typeof getCustomerById>>>;
