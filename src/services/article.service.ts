import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";
import type { ArticleCreateInput, ArticleUpdateInput, ArticleListQuery } from "@/schemas/article.schema";

export async function listArticles(query: ArticleListQuery) {
  const { page, pageSize, search, categoryId, brandId, isActive } = query;
  const skip = (page - 1) * pageSize;

  const where = {
    ...(search && {
      OR: [
        { designation: { contains: search } },
        { code: { contains: search } },
        { shortDesignation: { contains: search } },
      ],
    }),
    ...(categoryId && { categoryId }),
    ...(brandId && { brandId }),
    ...(isActive !== undefined && { isActive }),
  };

  const [data, total] = await Promise.all([
    prisma.article.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { designation: "asc" },
      include: {
        category: { select: { id: true, name: true } },
        brand: { select: { id: true, name: true } },
        unit: { select: { id: true, name: true, symbol: true } },
        barcodes: { select: { code: true, type: true } },
      },
    }),
    prisma.article.count({ where }),
  ]);

  return {
    data,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

export async function getArticleById(id: string) {
  const article = await prisma.article.findUnique({
    where: { id },
    include: {
      category: true,
      subCategory: true,
      brand: true,
      family: true,
      subFamily: true,
      unit: true,
      barcodes: true,
      variants: true,
    },
  });
  return article;
}

export async function getArticleByCode(code: string) {
  return prisma.article.findUnique({ where: { code } });
}

export async function createArticle(data: ArticleCreateInput, userId: string) {
  const article = await prisma.$transaction(async (tx) => {
    const art = await tx.article.create({ data }).catch((err) => {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")
        throw new Error(`Un article avec le code "${data.code}" existe déjà`);
      throw err;
    });
    await tx.articlePriceHistory.create({
      data: {
        articleId:     art.id,
        purchasePrice: art.purchasePrice,
        salePrice:     art.salePrice,
        promoPrice:    art.promoPrice ?? null,
        taxRate:       art.taxRate,
        validFrom:     art.createdAt,
        validTo:       null,
      },
    });
    return art;
  });

  await writeAuditLog({ userId, action: "CREATE", resource: "Article", resourceId: article.id, newValue: article });

  return article;
}

export async function updateArticle(id: string, data: ArticleUpdateInput, userId: string) {
  const existing = await prisma.article.findUnique({ where: { id } });
  if (!existing) throw new Error("Article introuvable");

  // historisation si prix modifié
  const priceFields = ["purchasePrice", "salePrice", "promoPrice", "taxRate"] as const;
  const priceChanged = priceFields.some(
    (f) => data[f] !== undefined && String(data[f]) !== String(existing[f])
  );

  const updated = await prisma.$transaction(async (tx) => {
    const art = await tx.article.update({ where: { id }, data }).catch((err) => {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002")
        throw new Error(`Un article avec le code "${data.code}" existe déjà`);
      throw err;
    });

    if (priceChanged) {
      const now = new Date();
      await tx.articlePriceHistory.updateMany({
        where: { articleId: id, validTo: null },
        data:  { validTo: now },
      });
      await tx.articlePriceHistory.create({
        data: {
          articleId:     id,
          purchasePrice: art.purchasePrice,
          salePrice:     art.salePrice,
          promoPrice:    art.promoPrice ?? null,
          taxRate:       art.taxRate,
          validFrom:     now,
          validTo:       null,
        },
      });
    }

    return art;
  });

  await writeAuditLog({ userId, action: "UPDATE", resource: "Article", resourceId: id, oldValue: existing, newValue: updated });

  return updated;
}

export async function deleteArticle(id: string, userId: string) {
  const existing = await prisma.article.findUnique({ where: { id } });
  if (!existing) throw new Error("Article introuvable");

  // soft delete
  const updated = await prisma.article.update({
    where: { id },
    data: { isActive: false },
  });

  await writeAuditLog({ userId, action: "DELETE", resource: "Article", resourceId: id, oldValue: existing });

  return updated;
}
