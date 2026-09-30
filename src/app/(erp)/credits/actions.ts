"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/require-permission";
import { auth } from "@/auth";
import { createCredit, payInstallment } from "@/services/credit.service";
import { z } from "zod";

const CreditCreateSchema = z.object({
  customerId:   z.string().min(1, "Client requis").max(50),
  totalAmount:  z.coerce.number().min(1, "Montant invalide").max(100_000_000),
  installments: z.coerce.number().int().min(1).max(60, "Maximum 60 mensualités"),
  startDate:    z.string().min(1, "Date requise").refine(v => !isNaN(Date.parse(v)), "Date invalide"),
  notes:        z.string().max(500).optional(),
});

export async function createCreditAction(_prev: unknown, formData: FormData) {
  const session = await auth();
  try { await requirePermission("credits:create"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const raw = {
    customerId:   formData.get("customerId"),
    totalAmount:  formData.get("totalAmount"),
    installments: formData.get("installments"),
    startDate:    formData.get("startDate"),
    notes:        formData.get("notes") || undefined,
  };

  const result = CreditCreateSchema.safeParse(raw);
  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Données invalides" };
  }

  try {
    const credit = await createCredit(result.data, session!.user!.id!);
    revalidatePath("/credits");
    return { success: true, id: credit.id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}

export async function payInstallmentAction(installmentId: string, creditId: string) {
  const session = await auth();
  try { await requirePermission("credits:manage"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  try {
    await payInstallment(installmentId, session?.user?.id);
    revalidatePath(`/credits/${creditId}`);
    revalidatePath("/credits");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}
