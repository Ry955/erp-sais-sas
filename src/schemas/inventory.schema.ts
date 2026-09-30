import { z } from "zod";

export const InventoryCreateSchema = z.object({
  locationId: z.string().min(1, "Dépôt requis"),
  type:       z.enum(["FULL", "ROTATING"]).default("FULL"),
  notes:      z.string().max(500).optional(),
});

export const InventoryLineUpdateSchema = z.object({
  countedQty: z.coerce.number().min(0, "Quantité invalide").max(100000),
});

export type InventoryCreateInput     = z.infer<typeof InventoryCreateSchema>;
export type InventoryLineUpdateInput = z.infer<typeof InventoryLineUpdateSchema>;
