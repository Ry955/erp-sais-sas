import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { ImportArticleRowSchema, COLUMN_ALIASES, type ImportArticleRow } from "@/schemas/import.schema";
import { Decimal } from "@prisma/client/runtime/library";

export type ImportResult = {
  total:    number;
  created:  number;
  updated:  number;
  errors:   { row: number; code: string; message: string }[];
};

// Normalise un nom de colonne : minuscules + trim
function normalizeKey(key: string): string {
  const lower = key.toLowerCase().trim();
  return COLUMN_ALIASES[lower] ?? lower;
}

// Parse le buffer du fichier (xlsx ou csv) → tableau de lignes brutes
export function parseFile(buffer: ArrayBuffer, filename: string): Record<string, unknown>[] {
  let workbook: XLSX.WorkBook;
  if (filename.match(/\.csv$/i)) {
    // CSV : décoder explicitement en UTF-8 pour éviter la corruption des accents
    const text = new TextDecoder("utf-8").decode(new Uint8Array(buffer));
    workbook = XLSX.read(text, { type: "string" });
  } else {
    workbook = XLSX.read(buffer, { type: "array" });
  }
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const raw   = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

  // Normaliser les clés
  return raw.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([k, v]) => [normalizeKey(k), v])
    )
  );
}

type RefMaps = {
  categories: Map<string, string>;
  brands:     Map<string, string>;
  families:   Map<string, string>;
  units:      Map<string, string>;
};

// Précharge des référentiels (évite N+1)
async function loadRefMaps(): Promise<RefMaps> {
  const [categories, brands, families, units] = await Promise.all([
    prisma.category.findMany({ select: { id: true, name: true } }),
    prisma.brand.findMany({ select: { id: true, name: true } }),
    prisma.family.findMany({ select: { id: true, name: true } }),
    prisma.unitOfMeasure.findMany({ select: { id: true, name: true, symbol: true } }),
  ]);
  return {
    categories: new Map(categories.map((c) => [c.name.toLowerCase(), c.id])),
    brands:     new Map(brands.map((b) => [b.name.toLowerCase(), b.id])),
    families:   new Map(families.map((f) => [f.name.toLowerCase(), f.id])),
    units:      new Map([
      ...units.map((u) => [u.name.toLowerCase(), u.id] as [string, string]),
      ...units.map((u) => [u.symbol.toLowerCase(), u.id] as [string, string]),
    ]),
  };
}

function resolveRelations(row: ImportArticleRow, maps: RefMaps) {
  return {
    categoryId: row.category ? maps.categories.get(row.category.toLowerCase()) : undefined,
    brandId:    row.brand    ? maps.brands.get(row.brand.toLowerCase())         : undefined,
    familyId:   row.family   ? maps.families.get(row.family.toLowerCase())      : undefined,
    unitId:     row.unit     ? (maps.units.get(row.unit.toLowerCase()))         : undefined,
  };
}

// Compare deux valeurs Decimal/number pour détecter un changement de prix
function priceChanged(
  existing: { purchasePrice: Decimal; salePrice: Decimal; taxRate: Decimal },
  row: ImportArticleRow
): boolean {
  return (
    existing.purchasePrice.toNumber() !== row.purchasePrice ||
    existing.salePrice.toNumber()     !== row.salePrice     ||
    existing.taxRate.toNumber()       !== row.taxRate
  );
}

const BATCH_SIZE = 100;

// Import principal — optimisé batch
export async function importArticles(
  buffer: ArrayBuffer,
  filename: string,
  userId: string
): Promise<ImportResult> {
  const rawRows = parseFile(buffer, filename);
  const result: ImportResult = { total: rawRows.length, created: 0, updated: 0, errors: [] };

  // 1. Valider toutes les lignes d'abord
  const refMaps    = await loadRefMaps();
  const validRows: { rowNum: number; row: ImportArticleRow }[] = [];

  for (let i = 0; i < rawRows.length; i++) {
    const rowNum = i + 2;
    const raw    = rawRows[i];
    const parsed = ImportArticleRowSchema.safeParse(raw);
    if (!parsed.success) {
      result.errors.push({
        row:     rowNum,
        code:    String(raw.code ?? "?"),
        message: parsed.error.issues.map((e) => e.message).join(", "),
      });
    } else {
      validRows.push({ rowNum, row: parsed.data });
    }
  }

  // 2. Charger TOUS les articles existants en UNE seule requête
  const codes = validRows.map(({ row }) => row.code);
  const existingArticles = await prisma.article.findMany({
    where:  { code: { in: codes } },
    select: { id: true, code: true, purchasePrice: true, salePrice: true, taxRate: true, promoPrice: true, createdAt: true },
  });
  const existingMap = new Map(existingArticles.map((a) => [a.code, a]));

  // 3. Séparer créations et mises à jour
  const toCreate: typeof validRows = [];
  const toUpdate: typeof validRows = [];

  for (const entry of validRows) {
    if (existingMap.has(entry.row.code)) {
      toUpdate.push(entry);
    } else {
      toCreate.push(entry);
    }
  }

  // 4. Créer les nouveaux articles par batches
  for (let i = 0; i < toCreate.length; i += BATCH_SIZE) {
    const batch = toCreate.slice(i, i + BATCH_SIZE);

    const data = batch.map(({ row }) => ({
      code:             row.code,
      designation:      row.designation,
      shortDesignation: row.shortDesignation,
      description:      row.description,
      taxRate:          row.taxRate,
      purchasePrice:    row.purchasePrice,
      salePrice:        row.salePrice,
      minStock:         row.minStock,
      maxStock:         row.maxStock,
      ...resolveRelations(row, refMaps),
    }));

    try {
      await prisma.article.createMany({ data, skipDuplicates: true });
      result.created += batch.length;
    } catch (err) {
      // En cas d'erreur batch, on reporte sur chaque ligne
      for (const { rowNum, row } of batch) {
        result.errors.push({
          row:     rowNum,
          code:    row.code,
          message: err instanceof Error ? err.message : "Erreur création batch",
        });
      }
    }
  }

  // 5. Récupérer les IDs des articles fraîchement créés pour l'historique de prix
  const createdCodes  = toCreate.map(({ row }) => row.code);
  const createdInDB   = createdCodes.length > 0
    ? await prisma.article.findMany({
        where:  { code: { in: createdCodes } },
        select: { id: true, code: true, purchasePrice: true, salePrice: true, taxRate: true, promoPrice: true, createdAt: true },
      })
    : [];
  const createdMap = new Map(createdInDB.map((a) => [a.code, a]));

  // 6. Insérer l'historique de prix des nouveaux articles en batch
  if (createdInDB.length > 0) {
    const priceHistoryData = createdInDB.map((a) => ({
      articleId:     a.id,
      purchasePrice: a.purchasePrice,
      salePrice:     a.salePrice,
      promoPrice:    a.promoPrice ?? null,
      taxRate:       a.taxRate,
      validFrom:     a.createdAt,
      validTo:       null as Date | null,
    }));

    for (let i = 0; i < priceHistoryData.length; i += BATCH_SIZE) {
      const batch = priceHistoryData.slice(i, i + BATCH_SIZE);
      await prisma.articlePriceHistory.createMany({ data: batch });
    }
  }

  // 7. Mettre à jour les articles existants par batches via $transaction
  for (let i = 0; i < toUpdate.length; i += BATCH_SIZE) {
    const batch = toUpdate.slice(i, i + BATCH_SIZE);

    try {
      await prisma.$transaction(async (tx) => {
        const now = new Date();

        for (const { rowNum, row } of batch) {
          const existing = existingMap.get(row.code)!;
          const relations = resolveRelations(row, refMaps);

          await tx.article.update({
            where: { code: row.code },
            data: {
              designation:      row.designation,
              shortDesignation: row.shortDesignation,
              description:      row.description,
              taxRate:          row.taxRate,
              purchasePrice:    row.purchasePrice,
              salePrice:        row.salePrice,
              minStock:         row.minStock,
              maxStock:         row.maxStock,
              ...relations,
            },
          });

          if (priceChanged(existing, row)) {
            await tx.articlePriceHistory.updateMany({
              where: { articleId: existing.id, validTo: null },
              data:  { validTo: now },
            });
            await tx.articlePriceHistory.create({
              data: {
                articleId:     existing.id,
                purchasePrice: row.purchasePrice,
                salePrice:     row.salePrice,
                promoPrice:    existing.promoPrice ?? null,
                taxRate:       row.taxRate,
                validFrom:     now,
                validTo:       null,
              },
            });
          }
        }
        result.updated += batch.length;
      });
    } catch (err) {
      for (const { rowNum, row } of batch) {
        result.errors.push({
          row:     rowNum,
          code:    row.code,
          message: err instanceof Error ? err.message : "Erreur mise à jour batch",
        });
        result.updated = Math.max(0, result.updated);
      }
    }
  }

  // 8. Enregistrer dans ImportHistory
  await prisma.importHistory.create({
    data: {
      fileName:    filename,
      type:        "ARTICLES",
      totalRows:   result.total,
      successRows: result.created + result.updated,
      errorRows:   result.errors.length,
      errors:      result.errors.length > 0 ? result.errors : undefined,
      userId,
    },
  });

  return result;
}
