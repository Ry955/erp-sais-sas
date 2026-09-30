import { z } from "zod";

export const UserCreateSchema = z.object({
  firstName:  z.string().min(1, { error: "Prénom requis" }).max(100),
  lastName:   z.string().min(1, { error: "Nom requis" }).max(100),
  email:      z.string().email({ error: "Email invalide" }).max(200),
  username:   z.string().min(3, { error: "Pseudo : 3 caractères minimum" }).max(50).optional(),
  systemRole: z.enum(["ADMIN", "MANAGER", "WAREHOUSE", "CASHIER", "VIEWER"]).default("VIEWER"),
});

export type UserCreateInput = z.infer<typeof UserCreateSchema>;

export const ROLE_LABELS: Record<string, string> = {
  ADMIN:     "Administrateur",
  MANAGER:   "Responsable",
  WAREHOUSE: "Magasinier",
  CASHIER:   "Caissier",
  VIEWER:    "Consultation",
};
