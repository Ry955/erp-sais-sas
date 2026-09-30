import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import type { InventoryCreateInput } from "@/schemas/inventory.schema";

async function notifyAdminsManagers(title: string, message: string, data?: object) {
  const targets = await prisma.user.findMany({
    where: { systemRole: { in: ["ADMIN", "MANAGER"] }, isActive: true },
    select: { id: true },
  });
  await prisma.notification.createMany({
    data: targets.map((u) => ({ userId: u.id, type: "INVENTORY", title, message, data })),
  });
}

export async function createInventory(input: InventoryCreateInput, userId: string) {
  const stocks = await prisma.stock.findMany({
    where:   { locationId: input.locationId, variantId: null },
    include: { article: { select: { id: true, designation: true, code: true } } },
  });

  const inventory = await prisma.inventory.create({
    data: {
      locationId: input.locationId,
      type:       input.type,
      status:     "COUNTING",
      notes:      input.notes,
      userId,
      lines: {
        create: stocks.map((s) => ({
          articleId: s.articleId,
          systemQty: s.physical,
          countedQty: 0,
          variance:   Number(s.physical) * -1,
        })),
      },
    },
    include: { lines: true, location: { select: { name: true } } },
  });

  await writeAuditLog({ userId, action: "CREATE", resource: "Inventory", resourceId: inventory.id });
  return inventory;
}

export async function updateInventoryLine(lineId: string, countedQty: number, userId: string) {
  const line = await prisma.inventoryLine.findUnique({
    where:   { id: lineId },
    include: { inventory: { select: { status: true } } },
  });
  if (!line) throw new Error("Ligne introuvable");
  if (line.inventory.status !== "COUNTING") throw new Error("Inventaire non modifiable");

  const variance = countedQty - Number(line.systemQty);
  return prisma.inventoryLine.update({
    where: { id: lineId },
    data:  { countedQty, variance },
  });
}

export async function validateInventory(inventoryId: string, userId: string) {
  const inventory = await prisma.inventory.findUnique({
    where:   { id: inventoryId },
    include: { location: { select: { name: true } } },
  });
  if (!inventory) throw new Error("Inventaire introuvable");

  const { updated, freshLines } = await prisma.$transaction(async (tx) => {
    // Atomic guard — prevents double-validation under concurrent requests
    const guard = await tx.inventory.updateMany({
      where: { id: inventoryId, status: "COUNTING" },
      data:  { status: "VALIDATED", closedAt: new Date() },
    });
    if (guard.count === 0) throw new Error("Inventaire déjà validé ou fermé");

    // Fresh read — prevents stale countedQty from concurrent updateInventoryLine
    const lines = await tx.inventoryLine.findMany({ where: { inventoryId } });

    for (const line of lines) {
      const counted = Number(line.countedQty);
      const stock = await tx.stock.findFirst({
        where: { articleId: line.articleId, locationId: inventory.locationId, variantId: null },
      });
      if (!stock) continue;

      const delta = counted - Number(stock.physical);
      if (delta === 0) continue;

      await tx.stock.update({
        where: { id: stock.id },
        data:  { physical: counted, available: { increment: delta } },
      });

      await tx.stockMovement.create({
        data: {
          articleId:  line.articleId,
          locationId: inventory.locationId,
          type:       "ADJUSTMENT",
          quantity:   delta,
          userId,
          reason:     `Inventaire INV-${inventoryId} — écart : ${delta > 0 ? "+" : ""}${delta}`,
          reference:  inventoryId,
        },
      });
    }

    return {
      updated:    await tx.inventory.findUniqueOrThrow({ where: { id: inventoryId } }),
      freshLines: lines,
    };
  });

  const varCount = freshLines.filter((l) => Number(l.variance) !== 0).length;
  if (varCount > 0) {
    await notifyAdminsManagers(
      "Inventaire validé avec écarts",
      `L'inventaire du dépôt "${inventory.location.name}" présente ${varCount} écart(s) — stock mis à jour.`,
      { inventoryId }
    );
  }

  await writeAuditLog({ userId, action: "VALIDATE", resource: "Inventory", resourceId: inventoryId });
  return updated;
}

export async function listInventories() {
  return prisma.inventory.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      location: { select: { name: true } },
      user:     { select: { firstName: true, lastName: true } },
      lines:    { select: { id: true, variance: true } },
    },
    take: 100,
  });
}

export async function getInventoryById(id: string) {
  return prisma.inventory.findUnique({
    where:   { id },
    include: {
      location: { select: { name: true, code: true } },
      user:     { select: { firstName: true, lastName: true } },
      lines: {
        include: { article: { select: { code: true, designation: true } } },
        orderBy: { article: { designation: "asc" } },
      },
    },
  });
}

export type InventoryRow    = Awaited<ReturnType<typeof listInventories>>[number];
export type InventoryDetail = NonNullable<Awaited<ReturnType<typeof getInventoryById>>>;
