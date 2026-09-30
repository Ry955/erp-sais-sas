import { z } from "zod";

export const ReceptionLineSchema = z.object({
  articleId: z.string().cuid("Sélectionnez un article"),
  quantity:  z.number({ error: "Quantité requise" }).positive("La quantité doit être supérieure à 0").max(100000),
  unitPrice: z.number().min(0, "Le prix ne peut pas être négatif").max(10_000_000).default(0),
});

export const ReceptionCreateSchema = z.object({
  supplierId: z.string().cuid("Sélectionnez un fournisseur"),
  locationId: z.string().cuid("Sélectionnez un dépôt de réception"),
  reference:  z.string().max(100).optional(),
  notes:      z.string().max(500).optional(),
  lines:      z.array(ReceptionLineSchema).min(1, "Ajoutez au moins une ligne d'article").max(200, "Maximum 200 lignes par réception"),
});

export type ReceptionCreateInput = z.infer<typeof ReceptionCreateSchema>;
export type ReceptionLine        = z.infer<typeof ReceptionLineSchema>;
