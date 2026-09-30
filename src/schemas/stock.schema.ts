import { z } from "zod";

export const StockListQuerySchema = z.object({
  locationId: z.string().cuid().optional(),
  search:     z.string().max(200).optional(),
  alert:      z.enum(["low", "out"]).optional(),
  page:       z.coerce.number().int().min(1).default(1),
  pageSize:   z.coerce.number().int().min(1).max(100).default(50),
});

export type StockListQuery = z.infer<typeof StockListQuerySchema>;
