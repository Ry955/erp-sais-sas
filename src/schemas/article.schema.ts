import { z } from "zod";

export const ArticleCreateSchema = z.object({
  code: z
    .string({ error: "Le code article est requis" })
    .min(1, "Le code ne peut pas être vide")
    .max(50, "Le code ne peut pas dépasser 50 caractères")
    .trim()
    .regex(/^[A-Za-z0-9\-_.]+$/, "Le code ne peut contenir que des lettres, chiffres, tirets, points et underscores"),

  designation: z
    .string({ error: "La désignation est requise" })
    .min(1, "La désignation ne peut pas être vide")
    .max(255)
    .trim(),

  shortDesignation: z.string().max(100).trim().optional(),
  description: z.string().max(5000).optional(),

  categoryId: z.string().optional(),
  subCategoryId: z.string().optional(),
  brandId: z.string().optional(),
  familyId: z.string().optional(),
  subFamilyId: z.string().optional(),
  unitId: z.string().optional(),

  taxRate: z
    .number()
    .min(0, "La TVA ne peut pas être négative")
    .max(100, "La TVA ne peut pas dépasser 100%")
    .default(20),

  purchasePrice: z
    .number()
    .min(0, "Le prix d'achat ne peut pas être négatif")
    .max(10_000_000)
    .default(0),

  salePrice: z
    .number()
    .min(0, "Le prix de vente ne peut pas être négatif")
    .max(10_000_000)
    .default(0),

  promoPrice: z
    .number()
    .min(0, "Le prix promotionnel ne peut pas être négatif")
    .max(10_000_000)
    .optional(),

  minStock: z
    .number()
    .int("Le stock minimum doit être un entier")
    .min(0)
    .max(1_000_000)
    .default(0),

  maxStock: z
    .number()
    .int("Le stock maximum doit être un entier")
    .min(0)
    .max(1_000_000)
    .default(0),

  isActive: z.boolean().default(true),
  // photoUrl is excluded — managed exclusively through updateArticlePhotoAction
});

// Pour la mise à jour, tous les champs sont optionnels
export const ArticleUpdateSchema = ArticleCreateSchema.partial();

// Schéma pour les filtres de liste
export const ArticleListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(200).optional(),
  categoryId: z.string().cuid().optional(),
  brandId: z.string().cuid().optional(),
  isActive: z.coerce.boolean().optional(),
});

export type ArticleCreateInput = z.infer<typeof ArticleCreateSchema>;
export type ArticleUpdateInput = z.infer<typeof ArticleUpdateSchema>;
export type ArticleListQuery = z.infer<typeof ArticleListQuerySchema>;
