import { z } from "zod";

export const TransferLineSchema = z.object({
  articleId: z.string().cuid("Sélectionnez un article"),
  quantity:  z.number({ error: "Quantité requise" }).positive("La quantité doit être supérieure à 0").max(100000),
});

export const TransferCreateSchema = z.object({
  fromLocationId: z.string().cuid("Sélectionnez le dépôt source"),
  toLocationId:   z.string().cuid("Sélectionnez le dépôt destination"),
  notes:          z.string().max(500).optional(),
  lines:          z.array(TransferLineSchema).min(1, "Ajoutez au moins une ligne").max(200, "Maximum 200 lignes par transfert"),
}).refine(
  (d) => d.fromLocationId !== d.toLocationId,
  { message: "Le dépôt source et le dépôt destination doivent être différents", path: ["toLocationId"] }
);

export type TransferCreateInput = z.infer<typeof TransferCreateSchema>;
export type TransferLine        = z.infer<typeof TransferLineSchema>;
