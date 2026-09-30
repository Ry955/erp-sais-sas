import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { StockListQuery } from "@/schemas/stock.schema";

export async function listStocks(query: StockListQuery) {
  const { locationId, search, alert, page, pageSize } = query;

  const where: Prisma.StockWhereInput = {
    article: { isActive: true },
    ...(locationId && { locationId }),
    ...(search && {
      article: {
        isActive: true,
        OR: [
          { code:        { contains: search } },
          { designation: { contains: search } },
        ],
      },
    }),
  };

  const stocks = await prisma.stock.findMany({
    where,
    include: {
      article:  { select: { code: true, designation: true, minStock: true, maxStock: true, unit: { select: { symbol: true } } } },
      location: { select: { code: true, name: true, type: true } },
    },
    orderBy: [{ location: { name: "asc" } }, { article: { code: "asc" } }],
  });

  // Filtrer les alertes après la requête (comparaison Decimal)
  const filtered = stocks.filter((s) => {
    if (!alert) return true;
    const physical = Number(s.physical);
    const min      = Number(s.minStock) || s.article.minStock;
    if (alert === "out") return physical === 0;
    if (alert === "low") return physical > 0 && physical < min;
    return true;
  });

  const total     = filtered.length;
  const totalPages = Math.ceil(total / pageSize) || 1;
  const data      = filtered.slice((page - 1) * pageSize, page * pageSize);

  return {
    data: data.map((s) => ({
      id:           s.id,
      articleId:    s.articleId,
      locationId:   s.locationId,
      articleCode:  s.article.code,
      designation:  s.article.designation,
      unit:         s.article.unit?.symbol ?? "pce",
      locationCode: s.location.code,
      locationName: s.location.name,
      locationType: s.location.type,
      physical:     Number(s.physical),
      available:    Number(s.available),
      reserved:     Number(s.reserved),
      inTransit:    Number(s.inTransit),
      minStock:     Number(s.minStock) || s.article.minStock,
      maxStock:     Number(s.maxStock) || s.article.maxStock,
    })),
    total,
    totalPages,
    page,
    pageSize,
  };
}

export async function listLocations() {
  return prisma.location.findMany({
    where: { isActive: true },
    select: { id: true, code: true, name: true, type: true },
    orderBy: { name: "asc" },
  });
}

export type StockRow = Awaited<ReturnType<typeof listStocks>>["data"][number];
