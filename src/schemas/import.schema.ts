import { z } from "zod";

// Schéma d'une ligne du fichier Excel/CSV (avant enrichissement)
export const ImportArticleRowSchema = z.object({
  code:             z.string().min(1, "Code requis").max(50).trim(),
  designation:      z.string().min(1, "Désignation requise").max(255).trim(),
  shortDesignation: z.string().max(100).trim().optional(),
  description:      z.string().max(5000).optional(),
  category:         z.string().max(200).trim().optional(),
  brand:            z.string().max(200).trim().optional(),
  family:           z.string().max(200).trim().optional(),
  unit:             z.string().max(50).trim().optional(),
  taxRate:          z.coerce.number().min(0).max(100).default(20),
  purchasePrice:    z.coerce.number().min(0).max(10_000_000).default(0),
  salePrice:        z.coerce.number().min(0).max(10_000_000).default(0),
  minStock:         z.coerce.number().int().min(0).max(1_000_000).default(0),
  maxStock:         z.coerce.number().int().min(0).max(1_000_000).default(0),
});

export type ImportArticleRow = z.infer<typeof ImportArticleRowSchema>;

// Colonnes attendues dans le fichier (noms normalisés)
export const EXPECTED_COLUMNS = [
  "code",
  "designation",
  "shortDesignation",
  "category",
  "brand",
  "family",
  "unit",
  "taxRate",
  "purchasePrice",
  "salePrice",
  "minStock",
  "maxStock",
] as const;

// Aliases de colonnes tolérés (FR / EN / variantes)
export const COLUMN_ALIASES: Record<string, string> = {
  "code article":       "code",
  "ref":                "code",
  "référence":          "code",
  "nom":                "designation",
  "libellé":            "designation",
  "libelle":            "designation",
  "désignation":        "designation",
  "designation courte": "shortDesignation",
  "catégorie":          "category",
  "categorie":          "category",
  "marque":             "brand",
  "famille":            "family",
  "unité":              "unit",
  "unite":              "unit",
  "tva":                "taxRate",
  "taux tva":           "taxRate",
  "prix achat":         "purchasePrice",
  "pa":                 "purchasePrice",
  "prix vente":         "salePrice",
  "pv":                 "salePrice",
  "stock min":          "minStock",
  "stock minimum":      "minStock",
  "stock max":          "maxStock",
  "stock maximum":      "maxStock",
};
