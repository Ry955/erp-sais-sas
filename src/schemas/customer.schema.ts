import { z } from "zod";

export const CustomerCreateSchema = z.object({
  firstName: z.string().min(1, "Prénom requis").max(100).trim(),
  lastName:  z.string().min(1, "Nom requis").max(100).trim(),
  phone:     z.string().max(30).optional(),
  email:     z.string().email("Email invalide").max(200).optional().or(z.literal("")),
  address:   z.string().max(500).optional(),
  birthDate: z.string().optional().refine(v => !v || !isNaN(Date.parse(v)), "Date de naissance invalide"),
  segment:   z.enum(["INDIVIDUAL", "PROFESSIONAL", "RESELLER", "VIP"]).default("INDIVIDUAL"),
});

export const CustomerUpdateSchema = CustomerCreateSchema.partial();

export type CustomerCreateInput = z.infer<typeof CustomerCreateSchema>;
export type CustomerUpdateInput = z.infer<typeof CustomerUpdateSchema>;
