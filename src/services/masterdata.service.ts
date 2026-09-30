import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

// ─── BACKFILL ─────────────────────────────────────────────────────────────────

export async function backfillMasterdataHistory() {
  const [cats, brands, families, suppliers] = await Promise.all([
    prisma.category.findMany({ include: { history: { where: { validTo: null } } } }),
    prisma.brand.findMany({ include: { history: { where: { validTo: null } } } }),
    prisma.family.findMany({ include: { history: { where: { validTo: null } } } }),
    prisma.supplier.findMany({ include: { history: { where: { validTo: null } } } }),
  ]);

  const ops: Promise<unknown>[] = [];

  for (const cat of cats) {
    if (cat.history.length === 0) {
      ops.push(prisma.categoryHistory.create({
        data: { categoryId: cat.id, name: cat.name, validFrom: cat.createdAt, validTo: null },
      }));
    }
  }
  for (const brand of brands) {
    if (brand.history.length === 0) {
      ops.push(prisma.brandHistory.create({
        data: { brandId: brand.id, name: brand.name, validFrom: brand.createdAt, validTo: null },
      }));
    }
  }
  for (const fam of families) {
    if (fam.history.length === 0) {
      ops.push(prisma.familyHistory.create({
        data: { familyId: fam.id, name: fam.name, validFrom: fam.createdAt, validTo: null },
      }));
    }
  }
  for (const sup of suppliers) {
    if (sup.history.length === 0) {
      ops.push(prisma.supplierHistory.create({
        data: {
          supplierId: sup.id, name: sup.name, phone: sup.phone, email: sup.email,
          address: sup.address, paymentTerms: sup.paymentTerms,
          validFrom: sup.createdAt, validTo: null,
        },
      }));
    }
  }

  await Promise.all(ops);
  return { filled: ops.length };
}

// ─── CATEGORIES ───────────────────────────────────────────────────────────────

export async function listCategories() {
  return prisma.category.findMany({
    include: {
      _count: { select: { articles: true } },
      history: { orderBy: { validFrom: "desc" } },
    },
    orderBy: { name: "asc" },
  });
}

export async function createCategory(name: string, userId: string) {
  const trimmed = name.trim();
  const existing = await prisma.category.findUnique({ where: { name: trimmed } });
  if (existing) throw new Error(`La catégorie "${trimmed}" existe déjà`);

  const category = await prisma.$transaction(async (tx) => {
    const cat = await tx.category.create({ data: { name: trimmed } });
    await tx.categoryHistory.create({
      data: { categoryId: cat.id, name: cat.name, validFrom: cat.createdAt, validTo: null },
    });
    return cat;
  });

  await writeAuditLog({ userId, action: "CREATE", resource: "Category", resourceId: category.id, newValue: category });
  return category;
}

export async function updateCategory(id: string, name: string, userId: string) {
  const trimmed  = name.trim();
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new Error("Catégorie introuvable");
  if (trimmed === existing.name) return existing;

  const conflict = await prisma.category.findUnique({ where: { name: trimmed } });
  if (conflict) throw new Error(`La catégorie "${trimmed}" existe déjà`);

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    await tx.categoryHistory.updateMany({ where: { categoryId: id, validTo: null }, data: { validTo: now } });
    const cat = await tx.category.update({ where: { id }, data: { name: trimmed } });
    await tx.categoryHistory.create({
      data: { categoryId: id, name: cat.name, validFrom: now, validTo: null },
    });
    return cat;
  });

  await writeAuditLog({ userId, action: "UPDATE", resource: "Category", resourceId: id, oldValue: existing, newValue: updated });
  return updated;
}

// ─── MARQUES ──────────────────────────────────────────────────────────────────

export async function listBrands() {
  return prisma.brand.findMany({
    include: {
      _count: { select: { articles: true } },
      history: { orderBy: { validFrom: "desc" } },
    },
    orderBy: { name: "asc" },
  });
}

export async function createBrand(name: string, userId: string) {
  const trimmed  = name.trim();
  const existing = await prisma.brand.findUnique({ where: { name: trimmed } });
  if (existing) throw new Error(`La marque "${trimmed}" existe déjà`);

  const brand = await prisma.$transaction(async (tx) => {
    const b = await tx.brand.create({ data: { name: trimmed } });
    await tx.brandHistory.create({
      data: { brandId: b.id, name: b.name, validFrom: b.createdAt, validTo: null },
    });
    return b;
  });

  await writeAuditLog({ userId, action: "CREATE", resource: "Brand", resourceId: brand.id, newValue: brand });
  return brand;
}

export async function updateBrand(id: string, name: string, userId: string) {
  const trimmed  = name.trim();
  const existing = await prisma.brand.findUnique({ where: { id } });
  if (!existing) throw new Error("Marque introuvable");
  if (trimmed === existing.name) return existing;

  const conflict = await prisma.brand.findUnique({ where: { name: trimmed } });
  if (conflict) throw new Error(`La marque "${trimmed}" existe déjà`);

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    await tx.brandHistory.updateMany({ where: { brandId: id, validTo: null }, data: { validTo: now } });
    const b = await tx.brand.update({ where: { id }, data: { name: trimmed } });
    await tx.brandHistory.create({
      data: { brandId: id, name: b.name, validFrom: now, validTo: null },
    });
    return b;
  });

  await writeAuditLog({ userId, action: "UPDATE", resource: "Brand", resourceId: id, oldValue: existing, newValue: updated });
  return updated;
}

// ─── FAMILLES ─────────────────────────────────────────────────────────────────

export async function listFamilies() {
  return prisma.family.findMany({
    include: {
      _count: { select: { articles: true } },
      history: { orderBy: { validFrom: "desc" } },
    },
    orderBy: { name: "asc" },
  });
}

export async function createFamily(name: string, userId: string) {
  const trimmed  = name.trim();
  const existing = await prisma.family.findUnique({ where: { name: trimmed } });
  if (existing) throw new Error(`La famille "${trimmed}" existe déjà`);

  const family = await prisma.$transaction(async (tx) => {
    const f = await tx.family.create({ data: { name: trimmed } });
    await tx.familyHistory.create({
      data: { familyId: f.id, name: f.name, validFrom: f.createdAt, validTo: null },
    });
    return f;
  });

  await writeAuditLog({ userId, action: "CREATE", resource: "Family", resourceId: family.id, newValue: family });
  return family;
}

export async function updateFamily(id: string, name: string, userId: string) {
  const trimmed  = name.trim();
  const existing = await prisma.family.findUnique({ where: { id } });
  if (!existing) throw new Error("Famille introuvable");
  if (trimmed === existing.name) return existing;

  const conflict = await prisma.family.findUnique({ where: { name: trimmed } });
  if (conflict) throw new Error(`La famille "${trimmed}" existe déjà`);

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    await tx.familyHistory.updateMany({ where: { familyId: id, validTo: null }, data: { validTo: now } });
    const f = await tx.family.update({ where: { id }, data: { name: trimmed } });
    await tx.familyHistory.create({
      data: { familyId: id, name: f.name, validFrom: now, validTo: null },
    });
    return f;
  });

  await writeAuditLog({ userId, action: "UPDATE", resource: "Family", resourceId: id, oldValue: existing, newValue: updated });
  return updated;
}

// ─── FOURNISSEURS ─────────────────────────────────────────────────────────────

export async function listSuppliers() {
  return prisma.supplier.findMany({
    include: {
      _count: { select: { purchaseOrders: true } },
      history: { orderBy: { validFrom: "desc" } },
    },
    orderBy: { name: "asc" },
  });
}

export async function createSupplier(
  data: { code: string; name: string; phone?: string; email?: string; address?: string; paymentTerms?: number },
  userId: string
) {
  const existing = await prisma.supplier.findUnique({ where: { code: data.code } });
  if (existing) throw new Error(`Le fournisseur avec le code "${data.code}" existe déjà`);

  const supplier = await prisma.$transaction(async (tx) => {
    const s = await tx.supplier.create({
      data: {
        code:         data.code,
        name:         data.name,
        phone:        data.phone,
        email:        data.email,
        address:      data.address,
        paymentTerms: data.paymentTerms ?? 30,
      },
    });
    await tx.supplierHistory.create({
      data: {
        supplierId:   s.id,
        name:         s.name,
        phone:        s.phone,
        email:        s.email,
        address:      s.address,
        paymentTerms: s.paymentTerms,
        validFrom:    s.createdAt,
        validTo:      null,
      },
    });
    return s;
  });

  await writeAuditLog({ userId, action: "CREATE", resource: "Supplier", resourceId: supplier.id, newValue: supplier });
  return supplier;
}

export async function updateSupplier(
  id: string,
  data: { name?: string; phone?: string; email?: string; address?: string; paymentTerms?: number },
  userId: string
) {
  const existing = await prisma.supplier.findUnique({ where: { id } });
  if (!existing) throw new Error("Fournisseur introuvable");

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const sup = await tx.supplier.update({ where: { id }, data });

    const changed =
      sup.name         !== existing.name         ||
      sup.phone        !== existing.phone        ||
      sup.email        !== existing.email        ||
      sup.address      !== existing.address      ||
      sup.paymentTerms !== existing.paymentTerms;

    if (changed) {
      await tx.supplierHistory.updateMany({ where: { supplierId: id, validTo: null }, data: { validTo: now } });
      await tx.supplierHistory.create({
        data: {
          supplierId:   id,
          name:         sup.name,
          phone:        sup.phone,
          email:        sup.email,
          address:      sup.address,
          paymentTerms: sup.paymentTerms,
          validFrom:    now,
          validTo:      null,
        },
      });
    }

    return sup;
  });

  await writeAuditLog({ userId, action: "UPDATE", resource: "Supplier", resourceId: id, oldValue: existing, newValue: updated });
  return updated;
}
