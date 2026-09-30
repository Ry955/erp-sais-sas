"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/require-permission";
import { auth } from "@/auth";
import { createGuarantee } from "@/services/guarantee.service";
import { z } from "zod";

const GuaranteeSchema = z.object({
  brand:          z.string().min(1, "Marque requise").max(200),
  purchaseDate:   z.string().min(1, "Date requise").refine(v => !isNaN(Date.parse(v)), "Date invalide"),
  durationMonths: z.coerce.number().int().min(1, "Durée invalide").max(120),
  customerId:     z.string().max(50).optional(),
  articleId:      z.string().max(50).optional(),
  saleId:         z.string().max(50).optional(),
  notes:          z.string().max(500).optional(),
});

export async function createGuaranteeAction(_prev: unknown, formData: FormData) {
  const session = await auth();
  try { await requirePermission("garanties:create"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const raw = {
    brand:          formData.get("brand"),
    purchaseDate:   formData.get("purchaseDate"),
    durationMonths: formData.get("durationMonths"),
    customerId:     formData.get("customerId") || undefined,
    articleId:      formData.get("articleId")  || undefined,
    notes:          formData.get("notes")       || undefined,
  };

  const result = GuaranteeSchema.safeParse(raw);
  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Données invalides" };
  }

  try {
    const g = await createGuarantee(result.data, session!.user!.id!);
    revalidatePath("/garanties");
    return { success: true, id: g.id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}
